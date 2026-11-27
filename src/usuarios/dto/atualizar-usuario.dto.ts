import { PartialType } from '@nestjs/swagger';
import { CriarUsuarioDto } from './criar-usuario.dto';

/** Todos os campos opcionais. Senha ausente = mantém a atual. */
export class AtualizarUsuarioDto extends PartialType(CriarUsuarioDto) {}
