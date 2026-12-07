import { ValidatorFn } from '@angular/forms';

/**
 * Lê um valor em reais ("1.234,56", "1234,5" ou "12.50").
 * Devolve null se o texto não for um valor com até 12 dígitos inteiros e duas casas.
 */
export function lerValor(texto: string): number | null {
  let limpo = texto.trim();
  // Ponto seguido de três dígitos é separador de milhar.
  if (/^-?[1-9]\d{0,2}(\.\d{3})+(,\d{1,2})?$/.test(limpo)) {
    limpo = limpo.replaceAll('.', '');
  }
  return /^-?\d{1,12}([,.]\d{1,2})?$/.test(limpo) ? Number(limpo.replace(',', '.')) : null;
}

/** Número no formato digitado no campo: "1234,50". */
export function formatarValor(valor: number): string {
  return valor.toFixed(2).replace('.', ',');
}

/** Texto só com espaços conta como vazio. */
export const preenchido: ValidatorFn = (campo) => (campo.value.trim() ? null : { required: true });

/** Qualquer valor em reais, inclusive zero e negativo (saldo inicial). */
export const valorEmReais: ValidatorFn = (campo) =>
  lerValor(campo.value) === null ? { valor: true } : null;

export const valorPositivo: ValidatorFn = (campo) =>
  (lerValor(campo.value) ?? 0) > 0 ? null : { valor: true };
