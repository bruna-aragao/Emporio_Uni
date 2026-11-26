import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsDateString, IsInt, IsNumber, IsOptional, Min } from 'class-validator';

export class RegistrarEntradaDto {
  @ApiProperty({ example: 24 })
  @IsInt({ message: 'Informe a quantidade.' })
  @Min(1, { message: 'A quantidade deve ser maior que zero.' })
  quantidade: number;

  @ApiProperty({ example: 3.2, description: 'Custo unitário desta compra (R$)' })
  @IsNumber({ maxDecimalPlaces: 2 }, { message: 'Informe o custo unitário.' })
  @Min(0, { message: 'O custo unitário não pode ser negativo.' })
  custoUnitario: number;

  @ApiProperty({ example: 4.5, description: 'Preço de venda a partir desta entrada (R$)' })
  @IsNumber({ maxDecimalPlaces: 2 }, { message: 'Informe o preço de venda.' })
  @Min(0.01, { message: 'O preço de venda deve ser maior que zero.' })
  precoVenda: number;

  @ApiPropertyOptional({ example: '2027-03-10', description: 'Validade deste carregamento (YYYY-MM-DD)' })
  @IsOptional()
  @IsDateString({}, { message: 'Informe a validade no formato AAAA-MM-DD.' })
  validade?: string;
}
