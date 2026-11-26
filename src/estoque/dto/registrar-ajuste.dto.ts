import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { MotivoAjuste } from '@prisma/client';
import { IsEnum, IsInt, IsOptional, IsString, MaxLength, Min } from 'class-validator';

export class RegistrarAjusteDto {
  @ApiProperty({ enum: MotivoAjuste })
  @IsEnum(MotivoAjuste, { message: 'Informe o motivo: PERDA, QUEBRA ou CONTAGEM.' })
  motivo: MotivoAjuste;

  @ApiProperty({
    example: 2,
    description: 'PERDA e QUEBRA: quantidade perdida (maior que zero). CONTAGEM: quantidade contada.',
  })
  @IsInt({ message: 'Informe a quantidade.' })
  @Min(0, { message: 'A quantidade não pode ser negativa.' })
  quantidade: number;

  @ApiPropertyOptional({ example: 'caixa molhada' })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  observacao?: string;
}
