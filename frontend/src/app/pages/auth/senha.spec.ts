import { FormControl } from '@angular/forms';
import { requisitosDaSenha, senhaValida } from './senha';

describe('senha', () => {
  const atendidos = (senha: string) => requisitosDaSenha(senha).map((r) => r.atendido);

  it('marca cada requisito: tamanho e só espaços', () => {
    expect(atendidos('')).toEqual([false, false]);
    expect(atendidos('        ')).toEqual([true, false]);
    expect(atendidos('segredo1')).toEqual([true, true]);
  });

  it('avisa "Senha longa demais" só acima de 72 bytes: 37 letras com acento já passam', () => {
    expect(requisitosDaSenha('a'.repeat(72))).toHaveLength(2);
    expect(requisitosDaSenha('á'.repeat(37))[2]).toEqual({
      texto: 'Senha longa demais',
      atendido: false,
    });
    expect(senhaValida(new FormControl('á'.repeat(37)))).toEqual({ senha: true });
  });

  it('só valida quando todos são atendidos', () => {
    expect(senhaValida(new FormControl('curta'))).toEqual({ senha: true });
    expect(senhaValida(new FormControl('segredo1'))).toBeNull();
  });
});
