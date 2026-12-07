import { ApplicationRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { Observable, of, throwError } from 'rxjs';
import { DialogosService } from '../../../common/dialogos.service';
import { CategoriaService } from '../../categorias/services/categoria.service';
import { ContaService } from '../../contas/services/conta.service';
import { Transacao } from '../model/transacao.model';
import { TransacaoService } from '../services/transacao.service';
import { TransacaoForm } from './transacao-form';

describe('TransacaoForm', () => {
  const mercado = { id: 1, nome: 'Mercado' };
  const pets = { id: 2, nome: 'Pets' };

  /** `respostas` são as chamadas a listar categorias, na ordem. */
  async function criar(transacao: Partial<Transacao> | null, ...respostas: Observable<unknown>[]) {
    let chamadas = 0;
    TestBed.configureTestingModule({
      providers: [
        { provide: MAT_DIALOG_DATA, useValue: transacao },
        { provide: MatDialogRef, useValue: { updateSize: () => undefined } },
        { provide: TransacaoService, useValue: {} },
        { provide: ContaService, useValue: { listar: () => of([]) } },
        {
          provide: CategoriaService,
          // O Observable é criado a cada assinatura para contar as buscas reais.
          useValue: {
            listar: () => new Observable((s) => respostas[chamadas++].subscribe(s)),
          },
        },
        { provide: DialogosService, useValue: { abrirFormulario: () => of(true) } },
      ],
    });
    const tela = TestBed.runInInjectionContext(() => new TransacaoForm());
    const estavel = () => TestBed.inject(ApplicationRef).whenStable();
    await estavel();
    return { tela, form: tela['form'], estavel };
  }

  const salva = { valor: 10, data: '2026-11-29', categoriaNome: 'Mercado' };

  it('na edição, deixa vazia a descrição que veio do nome da categoria', async () => {
    const { form } = await criar({ ...salva, descricao: 'Mercado' }, of([mercado]));
    expect(form.controls.descricao.value).toBe('');
  });

  it('na edição, mantém a descrição digitada', async () => {
    const { form } = await criar({ ...salva, descricao: 'Feira' }, of([mercado]));
    expect(form.controls.descricao.value).toBe('Feira');
  });

  it('com data inválida, nenhum atalho fica marcado e nada quebra', async () => {
    const { tela, form } = await criar(null, of([mercado]));
    form.controls.data.setValue(null as unknown as Date);
    expect(tela.ehDataEscolhida(new Date())).toBe(false);
    expect(() => tela.salvar()).not.toThrow();
  });

  it('seleciona o registro criado com "+ Nova"', async () => {
    const { tela, form, estavel } = await criar(null, of([mercado]), of([mercado, pets]));
    tela.novaCategoria();
    await estavel();
    expect(form.controls.categoriaId.value).toBe(2);
  });

  it('não adivinha o novo registro se a lista anterior não carregou', async () => {
    const falha = throwError(() => new Error('sem rede'));
    const { tela, form, estavel } = await criar(null, falha, of([mercado, pets]));
    tela.novaCategoria();
    await estavel();
    expect(form.controls.categoriaId.value).toBeNull();
  });

  it('recarrega a lista se a busca depois do cadastro falhar', async () => {
    const falha = throwError(() => new Error('sem rede'));
    const { tela, estavel } = await criar(null, of([mercado]), falha, of([mercado, pets]));
    tela.novaCategoria();
    await estavel();
    expect(tela['categorias'].value()).toEqual([mercado, pets]);
  });
});
