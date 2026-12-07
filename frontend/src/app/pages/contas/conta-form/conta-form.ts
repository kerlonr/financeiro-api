import { Component, inject } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { AvisoErro } from '../../../common/aviso-erro/aviso-erro';
import { EnvioFormulario } from '../../../common/envio-formulario';
import { formatarValor, lerValor, preenchido, valorEmReais } from '../../../common/validadores';
import { Conta } from '../model/conta.model';
import { ContaService } from '../services/conta.service';

/** Diálogo para criar (sem dados) ou editar (com a conta) uma conta. Fecha com true ao salvar. */
@Component({
  selector: 'app-conta-form',
  imports: [
    ReactiveFormsModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    AvisoErro,
  ],
  templateUrl: './conta-form.html',
})
export class ContaForm {
  private readonly contaService = inject(ContaService);
  private readonly dialogRef = inject(MatDialogRef<ContaForm>);

  protected readonly conta = inject<Conta | null>(MAT_DIALOG_DATA);
  protected readonly envio = new EnvioFormulario();
  protected readonly form = inject(NonNullableFormBuilder).group({
    nome: [this.conta?.nome ?? '', [Validators.required, preenchido, Validators.maxLength(60)]],
    saldoInicial: [
      formatarValor(this.conta?.saldoInicial ?? 0),
      [Validators.required, valorEmReais],
    ],
  });

  salvar(): void {
    const valores = this.form.getRawValue();
    const dados = {
      nome: valores.nome.trim(),
      saldoInicial: lerValor(valores.saldoInicial) ?? 0,
    };
    const requisicao = () =>
      this.conta
        ? this.contaService.atualizar(this.conta.id, dados)
        : this.contaService.criar(dados);

    this.envio.enviar(this.form, requisicao, () => this.dialogRef.close(true));
  }
}
