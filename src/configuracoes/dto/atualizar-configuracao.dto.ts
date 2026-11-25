import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsInt, IsOptional, IsString, MaxLength, Min } from 'class-validator';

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
}
