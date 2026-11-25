import { Body, Controller, Get, Put } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Perfil } from '@prisma/client';
import { Roles } from '../common/decorators/roles.decorator';
import { ConfiguracoesService } from './configuracoes.service';
import { AtualizarConfiguracaoDto } from './dto/atualizar-configuracao.dto';

@ApiTags('configuracoes')
@ApiBearerAuth()
@Controller('configuracoes')
export class ConfiguracoesController {
  constructor(private readonly service: ConfiguracoesService) {}

  @Get()
  obter() {
    return this.service.obter();
  }

  @Roles(Perfil.GERENTE)
  @Put()
  atualizar(@Body() dto: AtualizarConfiguracaoDto) {
    return this.service.atualizar(dto);
  }
}
