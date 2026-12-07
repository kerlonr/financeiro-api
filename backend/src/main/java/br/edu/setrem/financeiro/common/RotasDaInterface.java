package br.edu.setrem.financeiro.common;

import io.vertx.ext.web.Router;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.enterprise.event.Observes;

/**
 * O Angular troca de tela dentro do navegador. Quando alguém abre um endereço como /transacoes
 * direto, o servidor devolve a página inicial e o Angular mostra a tela certa.
 */
@ApplicationScoped
public class RotasDaInterface {

    // Tudo que não é da API e não tem ponto no caminho (arquivos têm extensão).
    private static final String TELAS = "^(?!/api(/|$))[^.]*$";

    void registrar(@Observes Router router) {
        router.getWithRegex(TELAS).handler(contexto -> {
            if (contexto.normalizedPath().equals("/")) {
                contexto.next();
            } else {
                contexto.reroute("/");
            }
        });
    }
}
