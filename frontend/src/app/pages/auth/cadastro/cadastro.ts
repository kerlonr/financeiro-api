import { Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { Router, RouterLink } from '@angular/router';
import { map } from 'rxjs';
import { AvisoErro } from '../../../common/aviso-erro/aviso-erro';
import { EnvioFormulario } from '../../../common/envio-formulario';
import { preenchido } from '../../../common/validadores';
import { requisitosDaSenha, senhaValida } from '../senha';
import { AuthService } from '../services/auth.service';

@Component({
  selector: 'app-cadastro',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    AvisoErro,
  ],
  templateUrl: './cadastro.html',
  styleUrl: '../auth.css',
})
export class Cadastro {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  protected readonly envio = new EnvioFormulario();
  protected readonly form = inject(NonNullableFormBuilder).group({
    nome: ['', [Validators.required, preenchido, Validators.maxLength(80)]],
    email: ['', [Validators.required, preenchido, Validators.email, Validators.maxLength(160)]],
    senha: ['', [Validators.required, senhaValida]],
  });

  protected readonly requisitos = toSignal(
    this.form.controls.senha.valueChanges.pipe(map(requisitosDaSenha)),
    { initialValue: requisitosDaSenha('') },
  );

  cadastrar(): void {
    this.envio.enviar(
      this.form,
      () => this.authService.cadastrar(this.form.getRawValue()),
      () => this.router.navigate(['/']),
    );
  }
}
