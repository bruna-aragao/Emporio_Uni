import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsInt, IsNotEmpty, IsOptional, IsString, MaxLength, Min } from 'class-validator';

export class CriarProdutoDto {
  @ApiProperty({ example: 'Arroz 5Kg' })
  @IsString()
  @IsNotEmpty({ message: 'Informe o nome do produto.' })
  @MaxLength(120)
  nome: string;

  @ApiProperty({ example: 1 })
  @IsInt({ message: 'Informe a categoria.' })
  categoriaId: number;

  @ApiPropertyOptional({ description: 'Se vazio, o sistema gera (EMP-000123). O prefixo EMP- é reservado.' })
  @IsOptional()
  @IsString()
  @MaxLength(40)
  codigo?: string;

  @ApiPropertyOptional({ description: 'Se vazio (null), vale o padrão das Configurações.', nullable: true })
  @IsOptional()
  @IsInt()
  @Min(0)
  estoqueMinimo?: number | null;
}
