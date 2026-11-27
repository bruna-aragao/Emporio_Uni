import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEmail, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

export class CancelarVendaDto {
  @ApiProperty({ example: 'Desistência do cliente' })
  @IsString()
  @IsNotEmpty({ message: 'Informe o motivo do cancelamento.' })
  @MaxLength(200)
  motivo: string;

  @ApiProperty({ description: 'Gerente: a própria senha. Vendedor: a senha do gerente que autoriza.' })
  @IsString()
  @IsNotEmpty({ message: 'Informe a senha.' })
  senha: string;

  @ApiPropertyOptional({ description: 'Só para Vendedor: e-mail do gerente que autoriza o cancelamento.' })
  @IsOptional()
  @IsEmail({}, { message: 'Informe um e-mail válido para o gerente.' })
  gerenteEmail?: string;
}
