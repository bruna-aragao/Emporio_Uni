/**
 * Fuso da loja (Salvador/BA = UTC-3, sem horário de verão desde 2019).
 * Usado para transformar "o dia 2026-11-26" em um intervalo de datas e horas.
 */
export const FUSO = '-03:00';

export function inicioDoDia(dia: string): Date {
  return new Date(`${dia}T00:00:00.000${FUSO}`);
}

export function fimDoDia(dia: string): Date {
  return new Date(`${dia}T23:59:59.999${FUSO}`);
}
