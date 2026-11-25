import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AtualizarConfiguracaoDto } from './dto/atualizar-configuracao.dto';

@Injectable()
export class ConfiguracoesService {
  constructor(private readonly prisma: PrismaService) {}

  /** A configuração é uma linha única (id = 1); é criada com os padrões se ainda não existir. */
  obter() {
    return this.prisma.configuracao.upsert({ where: { id: 1 }, update: {}, create: { id: 1 } });
  }

  atualizar(dto: AtualizarConfiguracaoDto) {
    return this.prisma.configuracao.upsert({ where: { id: 1 }, update: dto, create: { id: 1, ...dto } });
  }
}
