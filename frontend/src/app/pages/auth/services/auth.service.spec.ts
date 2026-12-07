import { TestBed } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';
import { Router } from '@angular/router';
import { AuthService } from './auth.service';
import { HttpClient } from '@angular/common/http';

describe('AuthService.encerrarLocalmente', () => {
  it('fecha os diálogos e volta ao login só quando havia alguém logado', () => {
    const dialog = { closeAll: vi.fn() };
    const router = { navigate: vi.fn() };
    TestBed.configureTestingModule({
      providers: [
        { provide: HttpClient, useValue: {} },
        { provide: MatDialog, useValue: dialog },
        { provide: Router, useValue: router },
      ],
    });
    const authService = TestBed.inject(AuthService);

    authService.encerrarLocalmente();
    expect(dialog.closeAll).not.toHaveBeenCalled();

    authService.usuario.set({ nome: 'Pessoa', email: 'pessoa@exemplo.com' });
    authService.encerrarLocalmente();
    expect(dialog.closeAll).toHaveBeenCalled();
    expect(router.navigate).toHaveBeenCalledWith(['/login']);
  });
});
