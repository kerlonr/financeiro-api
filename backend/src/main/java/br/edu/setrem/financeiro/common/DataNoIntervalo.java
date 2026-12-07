package br.edu.setrem.financeiro.common;

import jakarta.validation.Constraint;
import jakarta.validation.ConstraintValidator;
import jakarta.validation.ConstraintValidatorContext;
import jakarta.validation.Payload;

import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;
import java.time.LocalDate;

/** Datas aceitas pela API: de 2000-01-01 a 2100-12-31. Nulo fica a cargo do {@code @NotNull}. */
@Target({ElementType.FIELD, ElementType.PARAMETER})
@Retention(RetentionPolicy.RUNTIME)
@Constraint(validatedBy = DataNoIntervalo.Validador.class)
public @interface DataNoIntervalo {

    String message() default "Use uma data entre 01/01/2000 e 31/12/2100.";

    Class<?>[] groups() default {};

    Class<? extends Payload>[] payload() default {};

    class Validador implements ConstraintValidator<DataNoIntervalo, LocalDate> {

        private static final LocalDate MINIMA = LocalDate.of(2000, 1, 1);
        private static final LocalDate MAXIMA = LocalDate.of(2100, 12, 31);

        @Override
        public boolean isValid(LocalDate data, ConstraintValidatorContext contexto) {
            return data == null || !data.isBefore(MINIMA) && !data.isAfter(MAXIMA);
        }
    }
}
