import { ComponentType } from '@angular/cdk/portal';
import { Component, inject, ResourceRef } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import {
  FormControl,
  NonNullableFormBuilder,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { ErrorStateMatcher, ShowOnDirtyErrorStateMatcher } from '@angular/material/core';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { Observable, switchMap, tap } from 'rxjs';
import { AvisoErro } from '../../../common/aviso-erro/aviso-erro';
import { DATA_MAXIMA, DATA_MINIMA, deDataIso, diasAtras, paraDataIso } from '../../../common/datas';
import { DialogosService } from '../../../common/dialogos.service';
import { EnvioFormulario } from '../../../common/envio-formulario';
import { formatarValor, lerValor, valorPositivo } from '../../../common/validadores';
import { CategoriaForm } from '../../categorias/categoria-form/categoria-form';
import { CategoriaService } from '../../categorias/services/categoria.service';
import { ContaForm } from '../../contas/conta-form/conta-form';
import { Conta } from '../../contas/model/conta.model';
import { ContaService } from '../../contas/services/conta.service';
import { EscolhaChips } from '../escolha-chips/escolha-chips';
import { TipoTransacao, Transacao, TransacaoRequest } from '../model/transacao.model';
import { TransacaoService } from '../services/transacao.service';

/** Diálogo para lançar (sem dados) ou editar (com a transação) uma entrada ou saída. */
@Component({
  selector: 'app-transacao-form',
  imports: [
    ReactiveFormsModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatDatepickerModule,
    MatButtonToggleModule,
    MatButtonModule,
    AvisoErro,
    EscolhaChips,
  ],
  // O foco começa no Valor: sem isso, clicar em "+ Nova" já marcaria o campo vazio como erro.
  providers: [{ provide: ErrorStateMatcher, useClass: ShowOnDirtyErrorStateMatcher }],
  templateUrl: './transacao-form.html',
  styleUrl: './transacao-form.css',
})
export class TransacaoForm {
  private readonly transacaoService = inject(TransacaoService);
  private readonly contaService = inject(ContaService);
  private readonly categoriaService = inject(CategoriaService);
  private readonly dialogos = inject(DialogosService);
  private readonly dialogRef = inject(MatDialogRef<TransacaoForm>);

  protected readonly transacao = inject<Transacao | null>(MAT_DIALOG_DATA);
  protected readonly dataMinima = DATA_MINIMA;
  protected readonly dataMaxima = DATA_MAXIMA;
  protected readonly atalhos = [
    { rotulo: 'Hoje', data: diasAtras(0) },
    { rotulo: 'Ontem', data: diasAtras(1) },
  ];
  protected readonly envio = new EnvioFormulario();
  protected readonly form = inject(NonNullableFormBuilder).group({
    tipo: [this.transacao?.tipo ?? ('SAIDA' as TipoTransacao), Validators.required],
    valor: [
      this.transacao ? formatarValor(this.transacao.valor) : '',
      [Validators.required, valorPositivo],
    ],
    categoriaId: [this.transacao?.categoriaId ?? (null as number | null), Validators.required],
    contaId: [this.transacao?.contaId ?? (null as number | null), Validators.required],
    data: [this.transacao ? deDataIso(this.transacao.data) : diasAtras(0), Validators.required],
    descricao: [descricaoDigitada(this.transacao), Validators.maxLength(120)],
  });

  protected readonly contas = rxResource({
    stream: () => this.contaService.listar().pipe(tap((contas) => this.selecionarPrimeira(contas))),
    defaultValue: [],
  });
  protected readonly categorias = rxResource({
    stream: () => this.categoriaService.listar(),
    defaultValue: [],
  });

  constructor() {
    // Mais largo que os outros formulários: as duas colunas cabem inteiras em 1366x768.
    this.dialogRef.updateSize('760px');
  }

  usarData(data: Date): void {
    this.form.controls.data.setValue(data);
  }

  ehDataEscolhida(data: Date): boolean {
    // Data digitada inválida deixa o campo nulo.
    const escolhida = this.form.controls.data.value;
    return !!escolhida && paraDataIso(escolhida) === paraDataIso(data);
  }

  erroDaEscolha(campo: FormControl, lista: ResourceRef<unknown>, padrao: string): string | null {
    if (lista.error()) {
      return 'Não foi possível carregar as opções. Feche e tente novamente.';
    }
    return campo.touched && campo.invalid ? this.envio.erroDo(campo, padrao) : null;
  }

  novaConta(): void {
    this.criarOpcao(ContaForm, this.contaService.listar(), this.contas, this.form.controls.contaId);
  }

  novaCategoria(): void {
    this.criarOpcao(
      CategoriaForm,
      this.categoriaService.listar(),
      this.categorias,
      this.form.controls.categoriaId,
    );
  }

  salvar(): void {
    // Montado só na hora de enviar: com o formulário inválido a data pode ser nula.
    const dados = (valores = this.form.getRawValue()): TransacaoRequest => ({
      tipo: valores.tipo,
      valor: lerValor(valores.valor) ?? 0,
      descricao: valores.descricao.trim(),
      data: paraDataIso(valores.data),
      contaId: valores.contaId ?? 0,
      categoriaId: valores.categoriaId ?? 0,
    });
    const requisicao = () =>
      this.transacao
        ? this.transacaoService.atualizar(this.transacao.id, dados())
        : this.transacaoService.criar(dados());

    this.envio.enviar(this.form, requisicao, () => this.dialogRef.close(true));
  }

  private selecionarPrimeira(contas: Conta[]): void {
    if (this.form.controls.contaId.value === null && contas.length) {
      this.form.controls.contaId.setValue(contas[0].id);
    }
  }

  /** Abre o cadastro por cima deste diálogo e já seleciona o registro criado. */
  private criarOpcao<Item extends { id: number }>(
    cadastro: ComponentType<unknown>,
    listar: Observable<Item[]>,
    lista: ResourceRef<Item[]>,
    campo: FormControl<number | null>,
  ): void {
    // Sem a lista anterior carregada não há como saber qual registro é o novo.
    const antigos =
      lista.hasValue() && !lista.isLoading() ? new Set(lista.value().map((item) => item.id)) : null;
    this.dialogos
      .abrirFormulario(cadastro)
      .pipe(switchMap(() => listar))
      .subscribe({
        next: (itens) => {
          lista.set(itens);
          // A API não devolve o id criado: o novo é o que não estava na lista.
          const criado = antigos && itens.find((item) => !antigos.has(item.id));
          if (criado) {
            campo.setValue(criado.id);
          }
        },
        error: () => lista.reload(),
      });
  }
}

/** Descrição igual à categoria foi preenchida pela API: fica vazia para acompanhar a categoria. */
function descricaoDigitada(transacao: Transacao | null): string {
  return !transacao || transacao.descricao === transacao.categoriaNome ? '' : transacao.descricao;
}
