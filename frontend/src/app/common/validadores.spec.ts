import { FormControl } from '@angular/forms';
import { formatarValor, lerValor, preenchido, valorEmReais, valorPositivo } from './validadores';

describe('lerValor', () => {
  it('aceita vírgula, ponto decimal e separador de milhar', () => {
    expect(lerValor('12,50')).toBe(12.5);
    expect(lerValor(' 12.5 ')).toBe(12.5);
    expect(lerValor('1.234,56')).toBe(1234.56);
    expect(lerValor('1.234')).toBe(1234);
    expect(lerValor('-30,00')).toBe(-30);
  });

  it('recusa mais de duas casas, texto, vazio e valores grandes demais', () => {
    for (const texto of ['12,345', '0.001', '1,234.56', 'abc', '1e3', '', '1234567890123']) {
      expect(lerValor(texto), texto).toBeNull();
    }
  });

  it('é o inverso de formatarValor', () => {
    expect(formatarValor(1234.5)).toBe('1234,50');
    expect(lerValor(formatarValor(-0.07))).toBe(-0.07);
  });
});

describe('validadores', () => {
  const erros = (validador: typeof preenchido, texto: string) => validador(new FormControl(texto));

  it('trata texto só com espaços como vazio', () => {
    expect(erros(preenchido, '   ')).toEqual({ required: true });
    expect(erros(preenchido, ' a ')).toBeNull();
  });

  it('exige valor maior que zero só onde pedido', () => {
    expect(erros(valorPositivo, '0')).not.toBeNull();
    expect(erros(valorPositivo, '-1')).not.toBeNull();
    expect(erros(valorPositivo, '0,01')).toBeNull();
    expect(erros(valorEmReais, '-1')).toBeNull();
    expect(erros(valorEmReais, 'x')).not.toBeNull();
  });
});
