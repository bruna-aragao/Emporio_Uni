import { ApiPropertyOptional } from '@nestjs/swagger';
import { StatusVenda } from '@prisma/client';
import { IsEnum, IsOptional, Matches } from 'class-validator';

export class ListarVendasDto {
  @ApiPropertyOptional({ example: '2026-11-26', description: 'Dia inicial (AAAA-MM-DD)' })
  @IsOptional()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'Use o formato AAAA-MM-DD.' })
  de?: string;

  @ApiPropertyOptional({ example: '2026-11-26', description: 'Dia final (AAAA-MM-DD)' })
  @IsOptional()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'Use o formato AAAA-MM-DD.' })
  ate?: string;

  @ApiPropertyOptional({ enum: StatusVenda })
  @IsOptional()
  @IsEnum(StatusVenda)
  status?: StatusVenda;
}
