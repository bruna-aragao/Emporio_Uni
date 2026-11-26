import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, IsOptional, Max, Min } from 'class-validator';

export class ListarMovimentacoesDto {
  @ApiPropertyOptional({ description: 'Filtra pelas movimentações de um produto' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  produtoId?: number;

  @ApiPropertyOptional({ description: 'Quantidade máxima de registros (padrão 100)', example: 100 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(500)
  limite?: number;
}
