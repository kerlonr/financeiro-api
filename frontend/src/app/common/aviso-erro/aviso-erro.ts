import { Component, input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';

/** Erro geral de um formulário, com ícone. Não aparece quando não há mensagem. */
@Component({
  selector: 'app-aviso-erro',
  imports: [MatIconModule],
  templateUrl: './aviso-erro.html',
})
export class AvisoErro {
  readonly mensagem = input.required<string | null>();
}
