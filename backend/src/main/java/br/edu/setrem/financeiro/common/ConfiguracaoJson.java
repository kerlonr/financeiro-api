package br.edu.setrem.financeiro.common;

import com.fasterxml.jackson.databind.DeserializationFeature;
import com.fasterxml.jackson.databind.ObjectMapper;
import io.quarkus.jackson.ObjectMapperCustomizer;
import jakarta.inject.Singleton;

/** Ajustes do JSON recebido pela API. */
@Singleton
public class ConfiguracaoJson implements ObjectMapperCustomizer {

    // Sem isto o Jackson aceita a posição na lista de opções: "tipo": 0 gravaria ENTRADA.
    @Override
    public void customize(ObjectMapper mapper) {
        mapper.enable(DeserializationFeature.FAIL_ON_NUMBERS_FOR_ENUMS);
    }
}
