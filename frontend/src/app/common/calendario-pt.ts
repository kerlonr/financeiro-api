import { Injectable } from '@angular/core';
import { NativeDateAdapter } from '@angular/material/core';
import { MatDatepickerIntl } from '@angular/material/datepicker';
import { lerData } from './datas';

/** Textos do calendário do Material (botões e leitor de tela) em português. */
@Injectable()
export class CalendarioPt extends MatDatepickerIntl {
  override calendarLabel = 'Calendário';
  override openCalendarLabel = 'Abrir calendário';
  override closeCalendarLabel = 'Fechar calendário';
  override prevMonthLabel = 'Mês anterior';
  override nextMonthLabel = 'Próximo mês';
  override prevYearLabel = 'Ano anterior';
  override nextYearLabel = 'Próximo ano';
  override prevMultiYearLabel = '24 anos anteriores';
  override nextMultiYearLabel = 'Próximos 24 anos';
  override switchToMonthViewLabel = 'Escolher dia';
  override switchToMultiYearViewLabel = 'Escolher mês e ano';
  override startDateLabel = 'Data inicial';
  override endDateLabel = 'Data final';
  override comparisonDateLabel = 'Período de comparação';

  override formatYearRangeLabel(inicio: string, fim: string): string {
    return `${inicio} a ${fim}`;
  }
}

/** Lê a data digitada como dd/mm/aaaa: o adaptador nativo trocaria dia por mês (formato americano). */
@Injectable()
export class DatasPt extends NativeDateAdapter {
  override parse(valor: unknown): Date | null {
    if (typeof valor !== 'string') {
      return super.parse(valor);
    }
    return valor.trim() ? (lerData(valor) ?? this.invalid()) : null;
  }
}
