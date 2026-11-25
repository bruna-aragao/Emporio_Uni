import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString } from 'class-validator';

export type StatusEstoque = 'critico' | 'baixo' | 'ok';

export class ListarProdutosDto {
  @ApiPropertyOptional({ description: 'Busca por nome, código ou categoria' })
  @IsOptional()
  @IsString()
  q?: string;

  @ApiPropertyOptional({ enum: ['critico', 'baixo', 'ok'] })
  @IsOptional()
  @IsIn(['critico', 'baixo', 'ok'])
  status?: StatusEstoque;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  categoriaId?: number;
}
