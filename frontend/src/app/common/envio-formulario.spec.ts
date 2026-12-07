import { HttpErrorResponse } from '@angular/common/http';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { throwError } from 'rxjs';
import { EnvioFormulario } from './envio-formulario';

describe('EnvioFormulario', () => {
  const criarForm = () => new FormGroup({ nome: new FormControl('Mercado', Validators.required) });

  function enviarComErro(corpo: unknown) {
    const envio = new EnvioFormulario();
    const form = criarForm();
    const erro = new HttpErrorResponse({ status: 400, error: corpo });
    envio.enviar(
      form,
      () => throwError(() => erro),
      () => undefined,
    );
    return { envio, nome: form.controls.nome };
  }

  it('mostra o erro da API no campo de mesmo nome, sem aviso geral', () => {
    const { envio, nome } = enviarComErro({ campos: { nome: 'Nome já usado.' } });

    expect(envio.erroDo(nome, 'padrão')).toBe('Nome já usado.');
    expect(nome.touched).toBe(true);
    expect(envio.erro()).toBeNull();
    expect(envio.enviando()).toBe(false);
  });

  it('leva para o aviso o erro de campo que não existe no formulário', () => {
    const { envio } = enviarComErro({ campos: { outro: 'Erro em outro.' } });

    expect(envio.erro()).toBe('Erro em outro.');
  });

  it('leva para o aviso o erro sem campos e some quando o valor muda', () => {
    expect(enviarComErro({ mensagem: 'Regra.' }).envio.erro()).toBe('Regra.');

    const { envio, nome } = enviarComErro({ campos: { nome: 'Nome já usado.' } });
    nome.setValue('Outro');

    expect(nome.valid).toBe(true);
    expect(envio.erroDo(nome, 'padrão')).toBe('padrão');
  });
});
