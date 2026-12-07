import { FormControl, FormGroup } from '@angular/forms';
import { contasDiferentes } from './transferencia-form';

describe('contasDiferentes', () => {
  const validar = (origem: number | null, destino: number | null) =>
    contasDiferentes(
      new FormGroup({
        contaOrigemId: new FormControl(origem),
        contaDestinoId: new FormControl(destino),
      }),
    );

  it('recusa a mesma conta como origem e destino', () => {
    expect(validar(1, 1)).toEqual({ mesmaConta: true });
  });

  it('aceita contas diferentes ou ainda não escolhidas', () => {
    expect(validar(1, 2)).toBeNull();
    expect(validar(null, null)).toBeNull();
  });
});
