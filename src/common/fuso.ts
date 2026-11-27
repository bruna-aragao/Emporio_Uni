/**
 * Fuso da loja (Salvador/BA = UTC-3, sem horário de verão desde 2019).
 * Usado para transformar "o dia 2026-11-26" em um intervalo de datas e horas.
 */
export const FUSO = '-03:00';
const DESLOCAMENTO_MS = -3 * 60 * 60 * 1000;
const DIA_MS = 24 * 60 * 60 * 1000;

export function inicioDoDia(dia: string): Date {
  return new Date(`${dia}T00:00:00.000${FUSO}`);
}

export function fimDoDia(dia: string): Date {
  return new Date(`${dia}T23:59:59.999${FUSO}`);
}

/** Dia (AAAA-MM-DD) no fuso da loja em que um instante caiu. */
export function diaLocal(d: Date): string {
  return new Date(d.getTime() + DESLOCAMENTO_MS).toISOString().slice(0, 10);
}

/** Soma (ou subtrai) dias a um dia AAAA-MM-DD. */
export function somarDias(dia: string, n: number): string {
  const d = new Date(`${dia}T12:00:00.000Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** Todos os dias de `de` até `ate`, inclusive. */
export function diasEntre(de: string, ate: string): string[] {
  const dias: string[] = [];
  for (let d = de; d <= ate; d = somarDias(d, 1)) dias.push(d);
  return dias;
}

/** Quantos dias faltam de `de` até `ate` (negativo se `ate` já passou). */
export function diferencaDias(de: string, ate: string): number {
  return Math.round((Date.parse(`${ate}T12:00:00Z`) - Date.parse(`${de}T12:00:00Z`)) / DIA_MS);
}
