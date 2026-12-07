package br.edu.setrem.financeiro.common;

import java.util.Map;

/** Formato único de erro devolvido pela API. "campos" só aparece em erros de validação. */
public record ErroResponse(String mensagem, Map<String, String> campos) {

    public static final String CORPO_OBRIGATORIO = "Envie os dados no corpo da requisição.";

    public ErroResponse(String mensagem) {
        this(mensagem, null);
    }
}
