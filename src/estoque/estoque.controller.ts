import { Body, Controller, Get, Param, ParseIntPipe, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Perfil } from '@prisma/client';
import { Roles } from '../common/decorators/roles.decorator';
import { UsuarioAtual } from '../common/decorators/usuario-atual.decorator';
import { UsuarioAutenticado } from '../common/types';
import { ListarMovimentacoesDto } from './dto/listar-movimentacoes.dto';
import { RegistrarAjusteDto } from './dto/registrar-ajuste.dto';
import { RegistrarEntradaDto } from './dto/registrar-entrada.dto';
import { EstoqueService } from './estoque.service';

@ApiTags('estoque')
@ApiBearerAuth()
@Controller()
export class EstoqueController {
  constructor(private readonly service: EstoqueService) {}

  @Roles(Perfil.GERENTE)
  @Post('produtos/:id/entradas')
  entrada(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: RegistrarEntradaDto,
    @UsuarioAtual() usuario: UsuarioAutenticado,
  ) {
    return this.service.registrarEntrada(id, dto, usuario.id);
  }

  @Roles(Perfil.GERENTE)
  @Post('produtos/:id/ajustes')
  ajuste(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: RegistrarAjusteDto,
    @UsuarioAtual() usuario: UsuarioAutenticado,
  ) {
    return this.service.registrarAjuste(id, dto, usuario.id);
  }

  @Roles(Perfil.GERENTE)
  @Get('estoque/movimentacoes')
  movimentacoes(@Query() filtro: ListarMovimentacoesDto) {
    return this.service.movimentacoes(filtro);
  }

  /** Estoque mínimo sugerido para cada produto ativo, calculado pelas vendas dos últimos 30 dias. */
  @Roles(Perfil.GERENTE)
  @Get('estoque/sugestoes-minimo')
  sugestoesMinimo() {
    return this.service.sugestoesMinimo();
  }

  /** Produtos abaixo do mínimo (dashboard e UC10). Qualquer usuário logado. */
  @Get('estoque/alertas')
  alertas() {
    return this.service.alertas();
  }
}
