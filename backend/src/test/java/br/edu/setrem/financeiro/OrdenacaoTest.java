package br.edu.setrem.financeiro;

import io.quarkus.test.junit.QuarkusTest;
import org.junit.jupiter.api.Test;

import java.util.Map;

import static br.edu.setrem.financeiro.Api.como;
import static org.hamcrest.Matchers.contains;

@QuarkusTest
class OrdenacaoTest {

    @Test
    void contasECategoriasVemEmOrdemSemDiferenciarMaiusculas() {
        Map<String, String> usuario = Api.novoUsuario();
        Api.criarConta(usuario, "banco", "0");
        Api.criarConta(usuario, "Dinheiro", "0");
        Api.criarCategoria(usuario, "aluguel");
        Api.criarCategoria(usuario, "viagem");

        como(usuario).get("/api/contas").then().body("nome", contains("banco", "Carteira", "Dinheiro"));
        como(usuario).get("/api/painel").then().body("contas.nome", contains("banco", "Carteira", "Dinheiro"));
        como(usuario).get("/api/categorias").then().body("nome", contains("Alimentação", "aluguel", "Lazer",
                "Mercado", "Moradia", "Outros", "Salário", "Saúde", "Transporte", "viagem"));
    }
}
