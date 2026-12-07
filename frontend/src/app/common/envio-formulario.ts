import { signal } from '@angular/core';
import { AbstractControl } from '@angular/forms';
import { finalize, Observable } from 'rxjs';
import { errosPorCampo, mensagemDeErro } from './erro-api';

/**
 * Fluxo de envio usado por todos os formulários do app:
 * valida, bloqueia o botão enquanto envia e mostra os erros da API.
 */
export class EnvioFormulario {
  readonly enviando = signal(false);
  /** Erro que não pertence a nenhum campo; aparece no aviso do formulário. */
  readonly erro = signal<string | null>(null);

  enviar<T>(
    form: AbstractControl,
    requisicao: () => Observable<T>,
    aoConcluir: (resposta: T) => void,
  ): void {
    if (form.invalid) {
      form.markAllAsTouched();
      return;
    }

    this.enviando.set(true);
    this.erro.set(null);
    requisicao()
      .pipe(finalize(() => this.enviando.set(false)))
      .subscribe({
        next: aoConcluir,
        error: (erro) => this.mostrarErro(form, erro),
      });
  }

  /** Texto do erro de um campo: o da API, se houver, ou o da validação da tela. */
  erroDo(campo: AbstractControl, padrao: string): string {
    return campo.errors?.['api'] ?? padrao;
  }

  /** Leva cada erro da API para o campo de mesmo nome; o que sobrar vai para o aviso. */
  private mostrarErro(form: AbstractControl, erro: unknown): void {
    const campos = Object.entries(errosPorCampo(erro));
    let semCampo = campos.length ? null : mensagemDeErro(erro);

    for (const [nome, mensagem] of campos) {
      const campo = form.get(nome);
      if (campo) {
        campo.setErrors({ api: mensagem });
        campo.markAsTouched();
      } else {
        semCampo ??= mensagem;
      }
    }
    this.erro.set(semCampo);
  }
}
