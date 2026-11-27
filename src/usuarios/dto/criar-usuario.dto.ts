import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Perfil } from '@prisma/client';
import { IsBoolean, IsEmail, IsEnum, IsNotEmpty, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

export class CriarUsuarioDto {
  @ApiProperty({ example: 'Natasha Romanoff' })
  @IsString()
  @IsNotEmpty({ message: 'Informe o nome.' })
  @MaxLength(120)
  nome: string;

  @ApiProperty({ example: 'natasha@emporio.com' })
  @IsEmail({}, { message: 'Informe um e-mail válido.' })
  @MaxLength(120)
  email: string;

  @ApiProperty({ example: '123456', description: 'Mínimo de 6 caracteres. Guardada apenas como hash.' })
  @IsString()
  @MinLength(6, { message: 'A senha deve ter ao menos 6 caracteres.' })
  @MaxLength(72) // limite do bcrypt
  senha: string;

  @ApiProperty({ enum: Perfil })
  @IsEnum(Perfil, { message: 'Informe o cargo: GERENTE ou VENDEDOR.' })
  perfil: Perfil;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  ativo?: boolean;
}
