import { ForbiddenException, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
  ) {}

  async login(email: string, senha: string) {
    const usuario = await this.prisma.usuario.findUnique({ where: { email: email.trim().toLowerCase() } });
    const senhaOk = usuario ? await bcrypt.compare(senha, usuario.senhaHash) : false;

    // Mesma mensagem para e-mail inexistente e senha errada (não revela quais e-mails existem).
    if (!usuario || !senhaOk) throw new UnauthorizedException('E-mail ou senha inválidos.');
    if (!usuario.ativo) throw new ForbiddenException('Este usuário está inativo.');

    const accessToken = await this.jwt.signAsync({ sub: usuario.id, perfil: usuario.perfil });
    return {
      accessToken,
      usuario: { id: usuario.id, nome: usuario.nome, email: usuario.email, perfil: usuario.perfil },
    };
  }
}
