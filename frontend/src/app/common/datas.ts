/** Intervalo de datas aceito pela API. */
export const DATA_MINIMA = new Date(2000, 0, 1);
export const DATA_MAXIMA = new Date(2100, 11, 31);

/**
 * A API trabalha com datas sem horário no formato "AAAA-MM-DD".
 * As conversões usam a data local (não UTC) para o dia nunca "voltar" por causa do fuso.
 */
export function paraDataIso(data: Date): string {
  const mes = String(data.getMonth() + 1).padStart(2, '0');
  const dia = String(data.getDate()).padStart(2, '0');
  return `${data.getFullYear()}-${mes}-${dia}`;
}

export function deDataIso(dataIso: string): Date {
  const [ano, mes, dia] = dataIso.split('-').map(Number);
  return new Date(ano, mes - 1, dia);
}

/** Data digitada como "dd/mm/aaaa"; null se o formato ou o dia não existir (ex.: 31/02/2026). */
export function lerData(texto: string): Date | null {
  const partes = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(texto.trim());
  if (!partes) {
    return null;
  }
  const [dia, mes, ano] = partes.slice(1).map(Number);
  const data = new Date(ano, mes - 1, dia);
  return data.getDate() === dia && data.getMonth() === mes - 1 ? data : null;
}

/** Meia-noite local de hoje (0), ontem (1) e assim por diante. */
export function diasAtras(dias: number, hoje = new Date()): Date {
  return new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate() - dias);
}
