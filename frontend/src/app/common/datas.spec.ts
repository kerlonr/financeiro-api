import { deDataIso, diasAtras, lerData, paraDataIso } from './datas';

describe('datas', () => {
  it('volta dias a partir de hoje, atravessando mês e ano', () => {
    const hoje = new Date(2027, 0, 1, 15, 0);
    expect(paraDataIso(diasAtras(0, hoje))).toBe('2027-01-01');
    expect(paraDataIso(diasAtras(1, hoje))).toBe('2026-12-31');
  });

  it('converte a data local sem mudar o dia por causa do fuso', () => {
    // 23h: em UTC já seria o dia seguinte. toISOString() erraria aqui.
    expect(paraDataIso(new Date(2026, 10, 30, 23, 30))).toBe('2026-11-30');
  });

  it('completa mês e dia com zero à esquerda', () => {
    expect(paraDataIso(new Date(2026, 0, 5))).toBe('2026-01-05');
  });

  it('lê "AAAA-MM-DD" como meia-noite local do mesmo dia', () => {
    const data = deDataIso('2026-03-01');
    expect([data.getFullYear(), data.getMonth(), data.getDate(), data.getHours()]).toEqual([
      2026, 2, 1, 0,
    ]);
  });

  it('ida e volta preservam a data', () => {
    expect(paraDataIso(deDataIso('2026-12-31'))).toBe('2026-12-31');
  });

  it('lê dd/mm/aaaa sem trocar dia por mês e recusa data que não existe', () => {
    expect(lerData('03/12/2026')).toEqual(new Date(2026, 11, 3));
    expect(lerData(' 3/1/2026 ')).toEqual(new Date(2026, 0, 3));
    expect(lerData('31/02/2026')).toBeNull();
    expect(lerData('13/13/2026')).toBeNull();
    expect(lerData('2026-12-03')).toBeNull();
    expect(lerData('03/12/26')).toBeNull();
  });
});
