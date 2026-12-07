import { ValidatorFn } from '@angular/forms';

export interface Requisito {
  texto: string;
  atendido: boolean;
}

/** As mesmas regras da API, mostradas enquanto o usuário digita. */
export function requisitosDaSenha(senha: string): Requisito[] {
  const requisitos = [
    { texto: 'Pelo menos 8 caracteres', atendido: senha.length >= 8 },
    { texto: 'Não pode ser só espaços', atendido: senha.trim().length > 0 },
  ];
  // A API aceita até 72 bytes; acentos e emojis ocupam mais de um, então o aviso só aparece se passar.
  if (new TextEncoder().encode(senha).length > 72) {
    requisitos.push({ texto: 'Senha longa demais', atendido: false });
  }
  return requisitos;
}

export const senhaValida: ValidatorFn = (campo) =>
  requisitosDaSenha(campo.value).every((requisito) => requisito.atendido) ? null : { senha: true };
