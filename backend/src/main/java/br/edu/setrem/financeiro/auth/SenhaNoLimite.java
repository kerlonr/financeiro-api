package br.edu.setrem.financeiro.auth;

import jakarta.validation.Constraint;
import jakarta.validation.ConstraintValidator;
import jakarta.validation.ConstraintValidatorContext;
import jakarta.validation.Payload;

import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;
import java.nio.charset.StandardCharsets;

/**
 * O bcrypt só considera os primeiros 72 bytes. Como um acento ocupa mais de um byte,
 * contar caracteres ({@code @Size}) não basta.
 */
@Target({ElementType.FIELD, ElementType.PARAMETER})
@Retention(RetentionPolicy.RUNTIME)
@Constraint(validatedBy = SenhaNoLimite.Validador.class)
public @interface SenhaNoLimite {

    String message() default "Senha longa demais: o limite é 72 bytes (letras acentuadas contam mais).";

    Class<?>[] groups() default {};

    Class<? extends Payload>[] payload() default {};

    class Validador implements ConstraintValidator<SenhaNoLimite, String> {

        @Override
        public boolean isValid(String senha, ConstraintValidatorContext contexto) {
            return senha == null || senha.getBytes(StandardCharsets.UTF_8).length <= 72;
        }
    }
}
