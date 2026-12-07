package br.edu.setrem.financeiro;

import io.quarkus.test.junit.QuarkusTest;
import jakarta.inject.Inject;
import org.junit.jupiter.api.Test;

import javax.sql.DataSource;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.sql.Connection;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.util.ArrayList;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;

@QuarkusTest
class MigracaoTest {

    @Inject
    DataSource dataSource;

    @Test
    void v2RenomeiaNomesRepetidosSemApagarNada() throws SQLException, IOException {
        String longo = "a".repeat(60);

        // Tudo num schema temporário e desfeito pelo rollback: o banco dos outros testes não muda.
        try (Connection conexao = dataSource.getConnection(); Statement sql = conexao.createStatement()) {
            conexao.setAutoCommit(false);
            try {
                sql.execute("CREATE SCHEMA migracao");
                sql.execute("SET LOCAL search_path TO migracao");
                sql.execute(script("V1__schema_inicial.sql"));
                sql.execute("INSERT INTO usuario (id, nome, email, senha_hash) VALUES (1, 'a', 'a@a', 'x')");
                // "banco (2)" é um nome que o usuário já tinha: o renomeado não pode colidir com ele.
                sql.execute("INSERT INTO conta (id, usuario_id, nome) VALUES "
                        + "(1, 1, 'Banco'), (2, 1, 'banco'), (3, 1, 'banco (2)'), "
                        + "(4, 1, '" + longo + "'), (5, 1, '" + longo.toUpperCase() + "')");
                sql.execute("INSERT INTO categoria (id, usuario_id, nome) VALUES (1, 1, 'Pets'), (2, 1, 'PETS')");

                sql.execute(script("V2__nomes_unicos_sem_maiusculas.sql"));

                assertEquals(List.of("Banco", "banco [dup 2]", "banco (2)", longo, "A".repeat(34) + " [dup 5]"),
                        nomes(sql, "conta"));
                assertEquals(List.of("Pets", "PETS [dup 2]"), nomes(sql, "categoria"));
            } finally {
                conexao.rollback();
            }
        }
    }

    private static String script(String arquivo) throws IOException {
        try (InputStream entrada = Thread.currentThread().getContextClassLoader()
                .getResourceAsStream("db/migration/" + arquivo)) {
            return new String(entrada.readAllBytes(), StandardCharsets.UTF_8);
        }
    }

    private static List<String> nomes(Statement sql, String tabela) throws SQLException {
        List<String> nomes = new ArrayList<>();
        try (ResultSet linhas = sql.executeQuery("SELECT nome FROM " + tabela + " ORDER BY id")) {
            while (linhas.next()) {
                nomes.add(linhas.getString(1));
            }
        }
        return nomes;
    }
}
