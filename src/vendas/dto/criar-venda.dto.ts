import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { FormaPagamento } from '@prisma/client';
import { Type } from 'class-transformer';
import { ArrayMaxSize, ArrayMinSize, IsArray, IsEnum, IsInt, IsNumber, IsOptional, Min, ValidateNested } from 'class-validator';

export class ItemVendaDto {
  @ApiProperty({ example: 4 })
  @IsInt({ message: 'Produto inválido.' })
  produtoId: number;

  @ApiProperty({ example: 2 })
  @IsInt({ message: 'Informe a quantidade.' })
  @Min(1, { message: 'A quantidade deve ser maior que zero.' })
  quantidade: number;
}

export class CriarVendaDto {
  @ApiProperty({ type: [ItemVendaDto], description: 'Preço e custo nunca vêm do front: o back lê do produto.' })
  @IsArray()
  @ArrayMinSize(1, { message: 'Adicione ao menos um item.' })
  @ArrayMaxSize(200)
  @ValidateNested({ each: true })
  @Type(() => ItemVendaDto)
  itens: ItemVendaDto[];

  @ApiPropertyOptional({ example: 0, description: 'Desconto em reais (o front converte percentual em valor).' })
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 }, { message: 'Desconto inválido.' })
  @Min(0, { message: 'O desconto não pode ser negativo.' })
  desconto?: number;

  @ApiProperty({ enum: FormaPagamento })
  @IsEnum(FormaPagamento, { message: 'Informe a forma de pagamento.' })
  formaPagamento: FormaPagamento;
}
