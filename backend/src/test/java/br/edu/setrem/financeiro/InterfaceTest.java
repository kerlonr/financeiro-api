package br.edu.setrem.financeiro;

import io.quarkus.test.junit.QuarkusTest;
import org.junit.jupiter.api.Test;

import static io.restassured.RestAssured.given;
import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.equalTo;
import static org.hamcrest.Matchers.not;

/** O próprio Quarkus entrega as telas, com os cabeçalhos de segurança. */
@QuarkusTest
class InterfaceTest {

    @Test
    void enderecoDeTelaDevolveAPaginaInicialSemCache() {
        for (String caminho : new String[] {"/", "/transacoes", "/login"}) {
            given().get(caminho).then().statusCode(200)
                    .body(containsString("Página de teste"))
                    .header("Cache-Control", equalTo("no-cache"))
                    .header("Content-Security-Policy", containsString("default-src 'self'"))
                    .header("X-Frame-Options", equalTo("DENY"));
        }
    }

    @Test
    void apiEArquivoInexistenteNaoViramPagina() {
        given().get("/api/nao-existe").then().statusCode(401)
                .body(not(containsString("Página de teste")));
        given().get("/nao-existe.js").then().statusCode(404);
    }
}
