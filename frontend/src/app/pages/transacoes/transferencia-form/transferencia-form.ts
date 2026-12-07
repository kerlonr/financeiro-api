import { CurrencyPipe } from '@angular/common';
import { Component, computed, inject } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import {
  AbstractControl,
  NonNullableFormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { AvisoErro } from '../../../common/aviso-erro/aviso-erro';
import { DATA_MAXIMA, DATA_MINIMA, diasAtras, paraDataIso } from '../../../common/datas';
import { DialogosService } from '../../../common/dialogos.service';
import { EnvioFormulario } from '../../../common/envio-formulario';
import { lerValor, valorPositivo } from '../../../common/validadores';
import { ContaForm } from '../../contas/conta-form/conta-form';
import { ContaService } from '../../contas/services/conta.service';
import { TransferenciaRequest } from '../model/transacao.model';
import { TransacaoService } from '../services/transacao.service';

export function contasDiferentes(form: AbstractControl): ValidationErrors | null {
  const { contaOrigemId, contaDestinoId } = form.value;
  return contaOrigemId !== null && contaOrigemId === contaDestinoId ? { mesmaConta: true } : null;
}

/** Diálogo de transferência entre duas contas do usuário. */
@Component({
  selector: 'app-transferencia-form',
  imports: [
    ReactiveFormsModule,
    CurrencyPipe,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatDatepickerModule,
    MatButtonModule,
    AvisoErro,
  ],
  templateUrl: './transferencia-form.html',
})
export class TransferenciaForm {
  private readonly transacaoService = inject(TransacaoService);
  private readonly contaService = inject(ContaService);
  private readonly dialogos = inject(DialogosService);
  private readonly dialogRef = inject(MatDialogRef<TransferenciaForm>);

  protected readonly contas = rxResource({
    stream: () => this.contaService.listar(),
    defaultValue: [],
  });
  protected readonly faltaConta = computed(
    () => this.contas.hasValue() && this.contas.value().length < 2,
  );
  protected readonly dataMinima = DATA_MINIMA;
  protected readonly dataMaxima = DATA_MAXIMA;
  protected readonly envio = new EnvioFormulario();
  protected readonly form = inject(NonNullableFormBuilder).group(
    {
      contaOrigemId: [null as number | null, Validators.required],
      contaDestinoId: [null as number | null, Validators.required],
      valor: ['', [Validators.required, valorPositivo]],
      data: [diasAtras(0), Validators.required],
      descricao: ['', Validators.maxLength(120)],
    },
    { validators: contasDiferentes },
  );

  novaConta(): void {
    this.dialogos.abrirFormulario(ContaForm).subscribe(() => this.contas.reload());
  }

  salvar(): void {
    // Montado só na hora de enviar: com o formulário inválido a data pode ser nula.
    const dados = (valores = this.form.getRawValue()): TransferenciaRequest => ({
      contaOrigemId: valores.contaOrigemId ?? 0,
      contaDestinoId: valores.contaDestinoId ?? 0,
      valor: lerValor(valores.valor) ?? 0,
      data: paraDataIso(valores.data),
      descricao: valores.descricao.trim(),
    });

    this.envio.enviar(
      this.form,
      () => this.transacaoService.transferir(dados()),
      () => this.dialogRef.close(true),
    );
  }
}
