import { Controller, Get, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Perfil } from '@prisma/client';
import { Roles } from '../common/decorators/roles.decorator';
import { PeriodoDto } from './dto/periodo.dto';
import { RelatoriosService } from './relatorios.service';

@ApiTags('relatorios')
@ApiBearerAuth()
@Roles(Perfil.GERENTE) // Dashboard e Lucratividade são só do Gerente
@Controller()
export class RelatoriosController {
  constructor(private readonly service: RelatoriosService) {}

  /** KPIs do período, vendas dos últimos 7 dias, curva ABC, estoque baixo e validade próxima. */
  @Get('dashboard')
  dashboard(@Query() filtro: PeriodoDto) {
    return this.service.dashboard(filtro.periodo ?? 'hoje');
  }

  /** Receita, custo, lucro e margem: por dia, por categoria e por produto. */
  @Get('relatorios/lucratividade')
  lucratividade(@Query() filtro: PeriodoDto) {
    return this.service.lucratividade(filtro.periodo ?? '7');
  }
}
