import { Component, input, output } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatIconModule } from '@angular/material/icon';

/**
 * Escolha de uma opção em formato de chips, com "+ Nova" para cadastrar sem sair do formulário.
 * Usa o grupo de botões do Material porque nele a escolha nunca é desmarcada com um segundo clique.
 */
@Component({
  selector: 'app-escolha-chips',
  imports: [ReactiveFormsModule, MatButtonModule, MatButtonToggleModule, MatIconModule],
  templateUrl: './escolha-chips.html',
  styleUrl: './escolha-chips.css',
})
export class EscolhaChips {
  readonly rotulo = input.required<string>();
  readonly opcoes = input.required<{ id: number; nome: string }[]>();
  readonly campo = input.required<FormControl<number | null>>();
  readonly carregando = input(false);
  readonly erro = input<string | null>(null);
  readonly nova = output<void>();
}
