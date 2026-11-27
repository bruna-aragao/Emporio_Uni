import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';

export class AtualizarConfiguracaoDto {
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(120) nomeLoja?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(20) cnpj?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(200) endereco?: string;

  @ApiPropertyOptional({ description: 'Mínimo usado pelos produtos sem mínimo próprio', example: 10 })
  @IsOptional()
  @IsInt()
  @Min(0)
  estoqueMinimoPadrao?: number;

  @ApiPropertyOptional() @IsOptional() @IsBoolean() notificacaoEmail?: boolean;

  @ApiPropertyOptional({ description: 'Dias que o fornecedor leva para entregar (usado no estoque mínimo sugerido)', example: 7 })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(90)
  prazoReposicaoDias?: number;
}
