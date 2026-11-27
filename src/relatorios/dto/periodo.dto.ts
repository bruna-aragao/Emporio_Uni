import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional } from 'class-validator';

export const PERIODOS = ['hoje', '7', '30'] as const;
export type Periodo = (typeof PERIODOS)[number];

export class PeriodoDto {
  @ApiPropertyOptional({ enum: PERIODOS, description: 'hoje, últimos 7 dias ou últimos 30 dias (contando hoje)' })
  @IsOptional()
  @IsIn([...PERIODOS], { message: 'Período inválido. Use hoje, 7 ou 30.' })
  periodo?: Periodo;
}
