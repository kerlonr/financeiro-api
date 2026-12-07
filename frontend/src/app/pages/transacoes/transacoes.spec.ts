import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { DialogosService } from '../../common/dialogos.service';
import { CategoriaService } from '../categorias/services/categoria.service';
import { ContaService } from '../contas/services/conta.service';
import { Transacao } from './model/transacao.model';
import { TransacaoService } from './services/transacao.service';
import { Transacoes } from './transacoes';

describe('Transacoes', () => {
  const lista = { listar: () => of([]) };
  const abrirFormulario = vi.fn(() => of(true as const));

  function criar() {
    abrirFormulario.mockClear();
    TestBed.configureTestingModule({
      providers: [
        { provide: TransacaoService, useValue: { filtrar: () => of([]) } },
        { provide: ContaService, useValue: lista },
        { provide: CategoriaService, useValue: lista },
        { provide: DialogosService, useValue: { abrirFormulario, aoAlterar: () => undefined } },
      ],
    });
    return TestBed.runInInjectionContext(() => new Transacoes());
  }

  const clique = (alvo: Element) => ({ target: alvo }) as unknown as Event;
  const lancamento = { id: 1, tipo: 'SAIDA', valor: 10 } as Transacao;

  it('clicar na linha abre Editar', () => {
    criar().editarPelaLinha(lancamento, clique(document.createElement('span')));
    expect(abrirFormulario).toHaveBeenCalledOnce();
  });

  it('não edita pelo botão de três pontos nem uma transferência', () => {
    const tela = criar();
    const botao = document.createElement('button');
    botao.append(document.createElement('mat-icon'));
    tela.editarPelaLinha(lancamento, clique(botao.firstElementChild!));
    tela.editarPelaLinha({ ...lancamento, transferenciaId: 'x' }, clique(document.body));
    expect(abrirFormulario).not.toHaveBeenCalled();
  });
});
