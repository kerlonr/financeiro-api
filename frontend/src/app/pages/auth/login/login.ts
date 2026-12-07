import { Component, inject } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { Router, RouterLink } from '@angular/router';
import { AvisoErro } from '../../../common/aviso-erro/aviso-erro';
import { EnvioFormulario } from '../../../common/envio-formulario';
import { preenchido } from '../../../common/validadores';
import { AuthService } from '../services/auth.service';

@Component({
  selector: 'app-login',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    AvisoErro,
  ],
  templateUrl: './login.html',
  styleUrl: '../auth.css',
})
export class Login {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  protected readonly envio = new EnvioFormulario();
  protected readonly form = inject(NonNullableFormBuilder).group({
    email: ['', [Validators.required, preenchido, Validators.email]],
    senha: ['', [Validators.required, preenchido]],
  });

  entrar(): void {
    this.envio.enviar(
      this.form,
      () => this.authService.entrar(this.form.getRawValue()),
      () => this.router.navigate(['/']),
    );
  }
}
