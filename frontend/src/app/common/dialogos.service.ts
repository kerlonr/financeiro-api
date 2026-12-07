import { BreakpointObserver } from '@angular/cdk/layout';
import { ComponentType } from '@angular/cdk/portal';
import { inject, Injectable } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { catchError, EMPTY, filter, Observable, Subject, switchMap, tap } from 'rxjs';
import { Confirmacao, DadosConfirmacao } from './confirmacao/confirmacao';
import { mensagemDeErro } from './erro-api';

/** Interações repetidas em todas as telas de cadastro: abrir formulário, excluir e avisar o usuário. */
@Injectable({ providedIn: 'root' })
export class DialogosService {
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);
  private readonly telas = inject(BreakpointObserver);
  private readonly alteracoes = new Subject<void>();

  /**
   * Chama `recarregar` a cada registro salvo ou excluído em qualquer lugar do app,
   * enquanto a tela existir. Deve ser chamado no construtor do componente.
   */
  aoAlterar(recarregar: () => void): void {
    this.alteracoes.pipe(takeUntilDestroyed()).subscribe(recarregar);
  }

  /** Abre um formulário em diálogo. Emite apenas se o usuário salvou. */
  abrirFormulario<D>(formulario: ComponentType<unknown>, dados: D | null = null): Observable<true> {
    return this.dialog
      .open(formulario, {
        data: dados,
        autoFocus: 'first-tabbable',
        width: '480px',
        maxWidth: '95vw',
        maxHeight: '95dvh',
      })
      .afterClosed()
      .pipe(
        filter((salvou): salvou is true => salvou === true),
        tap(() => this.concluir('Salvo.')),
      );
  }

  /** Pede confirmação, executa a exclusão e avisa o resultado. Emite apenas se excluiu. */
  confirmarExclusao(
    confirmacao: DadosConfirmacao,
    exclusao: () => Observable<void>,
  ): Observable<void> {
    return this.dialog
      .open(Confirmacao, {
        data: confirmacao,
        width: '400px',
        maxWidth: '95vw',
        maxHeight: '95dvh',
      })
      .afterClosed()
      .pipe(
        filter((confirmou) => confirmou === true),
        switchMap(() => exclusao()),
        tap(() => this.concluir('Excluído.')),
        catchError((erro) => {
          this.avisar(mensagemDeErro(erro));
          return EMPTY;
        }),
      );
  }

  private concluir(mensagem: string): void {
    this.avisar(mensagem);
    this.alteracoes.next();
  }

  private avisar(mensagem: string): void {
    // Até 900px a parte de baixo tem a barra de menu, o botão flutuante e os botões dos diálogos.
    const noTopo = this.telas.isMatched('(max-width: 900px)');
    this.snackBar.open(mensagem, 'Fechar', {
      duration: 4000,
      verticalPosition: noTopo ? 'top' : 'bottom',
    });
  }
}
