import { SetMetadata } from '@nestjs/common';

export const IS_PUBLIC_KEY = 'isPublic';
/** Libera a rota para quem não está logado (ex.: login, health). */
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);
