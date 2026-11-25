import { SetMetadata } from '@nestjs/common';
import { Perfil } from '@prisma/client';

export const ROLES_KEY = 'roles';
/** Restringe a rota a um ou mais perfis. Sem o decorator, qualquer usuário logado acessa. */
export const Roles = (...perfis: Perfil[]) => SetMetadata(ROLES_KEY, perfis);
