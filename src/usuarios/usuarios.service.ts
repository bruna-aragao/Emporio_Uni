import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma, Usuario } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../prisma/prisma.service';
import { AtualizarUsuarioDto } from './dto/atualizar-usuario.dto';
import { CriarUsuarioDto } from './dto/criar-usuario.dto';

/** Nunca devolve o hash da senha. */
const publico = (u: Usuario) => ({ id: u.id, nome: u.nome, email: u.email, perfil: u.perfil, ativo: u.ativo });

@Injectable()
export class UsuariosService {
  constructor(private readonly prisma: PrismaService) {}

  async listar() {
    const usuarios = await this.prisma.usuario.findMany({ orderBy: { nome: 'asc' } });
    return usuarios.map(publico);
  }

  async criar(dto: CriarUsuarioDto) {
    const email = dto.email.trim().toLowerCase();
    await this.garantirEmailLivre(email);

    try {
      const criado = await this.prisma.usuario.create({
        data: {
          nome: dto.nome.trim(),
          email,
          senhaHash: await bcrypt.hash(dto.senha, 10),
          perfil: dto.perfil,
          ativo: dto.ativo ?? true,
        },
      });
      return publico(criado);
    } catch (e) {
      throw this.traduzirErro(e);
    }
  }

  async atualizar(id: number, dto: AtualizarUsuarioDto, atorId: number) {
    const atual = await this.prisma.usuario.findUnique({ where: { id } });
    if (!atual) throw new NotFoundException('Colaborador não encontrado.');

    // Evita o gerente se trancar para fora do sistema (sempre sobra ao menos o próprio gerente ativo).
    if (id === atorId) {
      if (dto.ativo === false) throw new BadRequestException('Você não pode inativar o seu próprio usuário.');
      if (dto.perfil !== undefined && dto.perfil !== atual.perfil) {
        throw new BadRequestException('Você não pode alterar o seu próprio cargo.');
      }
    }

    const data: Prisma.UsuarioUpdateInput = {};
    if (dto.nome !== undefined) data.nome = dto.nome.trim();
    if (dto.email !== undefined) {
      const email = dto.email.trim().toLowerCase();
      if (email !== atual.email) {
        await this.garantirEmailLivre(email, id);
        data.email = email;
      }
    }
    if (dto.senha !== undefined) data.senhaHash = await bcrypt.hash(dto.senha, 10);
    if (dto.perfil !== undefined) data.perfil = dto.perfil;
    if (dto.ativo !== undefined) data.ativo = dto.ativo; // inativado perde o acesso na hora (AuthGuard)

    try {
      const atualizado = await this.prisma.usuario.update({ where: { id }, data });
      return publico(atualizado);
    } catch (e) {
      throw this.traduzirErro(e);
    }
  }

  private async garantirEmailLivre(email: string, ignorarId?: number) {
    const existe = await this.prisma.usuario.findFirst({
      where: { email, NOT: ignorarId ? { id: ignorarId } : undefined },
    });
    if (existe) throw new ConflictException('Este e-mail já está cadastrado.');
  }

  private traduzirErro(e: unknown): unknown {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') {
      return new ConflictException('Este e-mail já está cadastrado.');
    }
    return e;
  }
}
