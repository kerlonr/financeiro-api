import { HttpErrorResponse } from '@angular/common/http';

interface ErroResponse {
  mensagem?: string;
  campos?: Record<string, string>;
}

/** Mensagens por campo enviadas pela API (vazio quando o erro não é de validação). */
export function errosPorCampo(erro: unknown): Record<string, string> {
  return (erro instanceof HttpErrorResponse && (erro.error as ErroResponse | null)?.campos) || {};
}

/** Texto amigável a partir de um erro da API (formato ErroResponse do backend). */
export function mensagemDeErro(erro: unknown): string {
  if (!(erro instanceof HttpErrorResponse)) {
    return 'Algo deu errado. Tente novamente.';
  }
  if (erro.status === 0) {
    return 'Sem conexão com o servidor.';
  }
  if (erro.status === 429) {
    return 'Muitas tentativas seguidas. Aguarde um minuto.';
  }

  const corpo = erro.error as ErroResponse | null;
  return (
    Object.values(errosPorCampo(erro))[0] ?? corpo?.mensagem ?? 'Algo deu errado. Tente novamente.'
  );
}
