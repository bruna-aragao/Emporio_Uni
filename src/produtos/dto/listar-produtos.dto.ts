import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString } from 'class-validator';

export type StatusEstoque = 'critico' | 'baixo' | 'ok';
export type Situacao = 'ativos' | 'inativos' | 'todos';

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

  @ApiPropertyOptional({
    enum: ['ativos', 'inativos', 'todos'],
    description: 'Padrão: ativos. Inativos e todos só para Gerente (o Vendedor sempre recebe só os ativos).',
  })
  @IsOptional()
  @IsIn(['ativos', 'inativos', 'todos'], { message: 'Situação inválida. Use ativos, inativos ou todos.' })
  situacao?: Situacao;
}
