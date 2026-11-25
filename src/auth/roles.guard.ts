import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Perfil } from '@prisma/client';
import { ROLES_KEY } from '../common/decorators/roles.decorator';

/** Guard global: confere o perfil quando a rota tem @Roles(...). */
@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(ctx: ExecutionContext): boolean {
    const perfis = this.reflector.getAllAndOverride<Perfil[]>(ROLES_KEY, [ctx.getHandler(), ctx.getClass()]);
    if (!perfis || perfis.length === 0) return true;

    const usuario = ctx.switchToHttp().getRequest().user;
    if (!usuario || !perfis.includes(usuario.perfil)) {
      throw new ForbiddenException('Você não tem permissão para esta ação.');
    }
    return true;
  }
}
