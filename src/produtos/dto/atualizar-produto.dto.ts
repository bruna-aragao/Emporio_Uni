import { ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { IsBoolean, IsOptional } from 'class-validator';
import { CriarProdutoDto } from './criar-produto.dto';

export class AtualizarProdutoDto extends PartialType(CriarProdutoDto) {
  @ApiPropertyOptional({ description: 'false = inativa o produto (some das listagens)' })
  @IsOptional()
  @IsBoolean()
  ativo?: boolean;
}
