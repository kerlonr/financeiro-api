package br.edu.setrem.financeiro.common;

import br.edu.setrem.financeiro.auth.AutenticacaoException;
import com.fasterxml.jackson.databind.exc.MismatchedInputException;
import io.quarkus.logging.Log;
import jakarta.validation.ConstraintViolation;
import jakarta.validation.ConstraintViolationException;
import jakarta.validation.Path;
import jakarta.ws.rs.NotFoundException;
import jakarta.ws.rs.WebApplicationException;
import jakarta.ws.rs.core.Response.Status;
import org.jboss.resteasy.reactive.RestResponse;
import org.jboss.resteasy.reactive.server.ServerExceptionMapper;

import java.util.Map;
import java.util.TreeMap;

/** Converte exceções em respostas HTTP com o corpo padrão {@link ErroResponse}. */
public class TratadorErros {

    private static final String REQUISICAO_INVALIDA = "Requisição inválida. Confira o formato dos dados enviados.";

    @ServerExceptionMapper
    public RestResponse<ErroResponse> regraNegocio(RegraNegocioException e) {
        return erro(422, e.getMessage());
    }

    // As telas já validam antes; o banco só recusa quando duas operações acontecem ao mesmo tempo.
    @ServerExceptionMapper
    public RestResponse<ErroResponse> restricaoDoBanco(org.hibernate.exception.ConstraintViolationException e) {
        // Só o nome da restrição: a mensagem do banco traz os valores digitados.
        Log.warnf("Restrição do banco violada: %s", e.getConstraintName());
        return erro(422, "Os dados mudaram durante a operação. Atualize a página e tente novamente.");
    }

    /** Valor que passa na validação mas o banco não aceita, como texto com o caractere nulo. */
    @ServerExceptionMapper
    public RestResponse<ErroResponse> dadoRecusadoPeloBanco(org.hibernate.exception.DataException e) {
        return erro(400, REQUISICAO_INVALIDA);
    }

    /** Corpo com tipo inválido: texto onde se esperava número, data ou opção inexistente. */
    @ServerExceptionMapper
    public RestResponse<ErroResponse> tipoInvalido(MismatchedInputException e) {
        return erro(400, REQUISICAO_INVALIDA);
    }

    /** Demais erros de protocolo: JSON mal formado, método ou Content-Type não aceitos. */
    @ServerExceptionMapper
    public RestResponse<ErroResponse> protocolo(WebApplicationException e) {
        return erro(e.getResponse().getStatus(), REQUISICAO_INVALIDA);
    }

    @ServerExceptionMapper
    public RestResponse<ErroResponse> autenticacao(AutenticacaoException e) {
        return RestResponse.status(Status.UNAUTHORIZED, new ErroResponse(e.getMessage()));
    }

    @ServerExceptionMapper
    public RestResponse<ErroResponse> naoEncontrado(NotFoundException e) {
        // O Quarkus responde "não encontrado", com causa, quando não converte um parâmetro da URL (ex.: id "abc").
        if (e.getCause() != null) {
            return erro(400, "Parâmetro de URL inválido.");
        }
        return erro(404, "Registro não encontrado.");
    }

    @ServerExceptionMapper
    public RestResponse<ErroResponse> validacao(ConstraintViolationException e) {
        Map<String, String> campos = new TreeMap<>();
        for (ConstraintViolation<?> violacao : e.getConstraintViolations()) {
            campos.putIfAbsent(nomeDoCampo(violacao.getPropertyPath()), violacao.getMessage());
        }
        return RestResponse.status(Status.BAD_REQUEST, new ErroResponse("Dados inválidos.", campos));
    }

    private static RestResponse<ErroResponse> erro(int status, String mensagem) {
        return RestResponse.ResponseBuilder.<ErroResponse>create(status).entity(new ErroResponse(mensagem)).build();
    }

    private String nomeDoCampo(Path caminho) {
        String nome = "";
        for (Path.Node no : caminho) {
            nome = no.getName();
        }
        return nome;
    }
}
