package br.edu.setrem.financeiro;

import io.quarkus.test.junit.QuarkusTest;
import io.restassured.http.ContentType;
import org.junit.jupiter.api.Test;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.CompletableFuture;
import java.util.function.IntFunction;
import java.util.function.Supplier;
import java.util.logging.Level;
import java.util.logging.Logger;
import java.util.stream.IntStream;

import static br.edu.setrem.financeiro.Api.como;
import static io.restassured.RestAssured.given;
import static org.hamcrest.Matchers.equalTo;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.notNullValue;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

/** Todo erro volta no formato { mensagem, campos? }. */
@QuarkusTest
class ErroTest {

    @Test
    void corpoMalFormadoOuComTipoInvalidoResponde400ComMensagem() {
        Map<String, String> usuario = Api.novoUsuario();
        List<String> corpos = List.of(
                "{\"contaId\": ",
                "{\"contaId\": \"abc\"}",
                "{\"valor\": \"dez\"}",
                "{\"tipo\": \"OUTRO\"}",
                "{\"data\": \"ontem\"}",
                "[]");

        for (String corpo : corpos) {
            como(usuario).body(corpo).post("/api/transacoes")
                    .then().statusCode(400).body("mensagem", notNullValue());
        }
    }

    @Test
    void tipoComoNumeroResponde400SemGravar() {
        Map<String, String> usuario = Api.novoUsuario();
        long conta = Api.criarConta(usuario, "Corrente", "0");
        long categoria = Api.criarCategoria(usuario, "Geral");

        for (Object tipo : List.of(0, "0")) {
            Map<String, Object> corpo = new HashMap<>(Api.transacao(conta, categoria, "SAIDA", "1.00"));
            corpo.put("tipo", tipo);
            como(usuario).body(corpo).post("/api/transacoes")
                    .then().statusCode(400).body("mensagem", notNullValue());
        }
        como(usuario).get(Api.TRANSACOES_2026).then().body("", hasSize(0));
    }

    // O aviso do Arjuna sobre falha no commit repete o valor digitado; os erros continuam no log.
    @Test
    void logDoCommitSoRegistraErros() {
        Logger arjuna = Logger.getLogger("com.arjuna.ats.arjuna");

        assertFalse(arjuna.isLoggable(Level.WARNING));
        assertTrue(arjuna.isLoggable(Level.SEVERE));
    }

    @Test
    void corpoVazioResponde400() {
        Map<String, String> usuario = Api.novoUsuario();

        como(usuario).post("/api/categorias").then().statusCode(400)
                .body("campos.request", equalTo("Envie os dados no corpo da requisição."));
        given().contentType(ContentType.JSON).post("/api/auth/login").then().statusCode(400)
                .body("mensagem", notNullValue());
    }

    @Test
    void contentTypeNaoAceitoResponde415ComMensagem() {
        given().cookies(Api.novoUsuario()).contentType(ContentType.TEXT).body("nome=x")
                .post("/api/categorias")
                .then().statusCode(415).body("mensagem", notNullValue());
    }

    @Test
    void parametroDeUrlInvalidoResponde400() {
        Map<String, String> usuario = Api.novoUsuario();

        como(usuario).delete("/api/contas/abc")
                .then().statusCode(400).body("mensagem", equalTo("Parâmetro de URL inválido."));
        como(usuario).get(Api.TRANSACOES_2026 + "&contaId=abc")
                .then().statusCode(400).body("mensagem", equalTo("Parâmetro de URL inválido."));
        como(usuario).get("/api/transacoes?inicio=abc&fim=2026-01-31")
                .then().statusCode(400).body("mensagem", equalTo("Parâmetro de URL inválido."));
    }

    @Test
    void textoComCaractereNuloResponde400() {
        // No meio do nome: nas pontas o trim() removeria antes de chegar ao banco.
        como(Api.novoUsuario()).body(Map.of("nome", "a\0b")).post("/api/categorias")
                .then().statusCode(400).body("mensagem", notNullValue());
    }

    @Test
    void idInexistenteContinuaRespondendo404() {
        como(Api.novoUsuario()).delete("/api/contas/999999999")
                .then().statusCode(404).body("mensagem", equalTo("Registro não encontrado."));
    }

    @Test
    void criacoesSimultaneasComOMesmoNomeGravamSoUma() {
        Map<String, String> usuario = Api.novoUsuario();

        List<Integer> status = aoMesmoTempo(i -> () -> como(usuario).body(Map.of("nome", "Viagem"))
                .post("/api/categorias").statusCode());

        assertEquals(1, status.stream().filter(s -> s == 201).count(), status.toString());
        assertEquals(status.size() - 1, status.stream().filter(s -> s == 422).count(), status.toString());
    }

    // Na edição o banco só recusa no commit, um caminho diferente do da criação.
    @Test
    void edicoesSimultaneasParaOMesmoNomeGravamSoUma() {
        Map<String, String> usuario = Api.novoUsuario();
        List<Long> contas = IntStream.range(0, 8)
                .mapToObj(i -> Api.criarConta(usuario, "Conta " + i, "0"))
                .toList();

        List<Integer> status = aoMesmoTempo(i -> () -> como(usuario)
                .body(Map.of("nome", "Mesma", "saldoInicial", "0"))
                .put("/api/contas/" + contas.get(i)).statusCode());

        assertEquals(1, status.stream().filter(s -> s == 204).count(), status.toString());
        assertEquals(status.size() - 1, status.stream().filter(s -> s == 422).count(), status.toString());
    }

    private static List<Integer> aoMesmoTempo(IntFunction<Supplier<Integer>> chamada) {
        List<CompletableFuture<Integer>> chamadas = IntStream.range(0, 8)
                .mapToObj(i -> CompletableFuture.supplyAsync(chamada.apply(i)))
                .toList();
        return chamadas.stream().map(CompletableFuture::join).toList();
    }
}
