import { Body, Controller, Get, HttpCode, Param, ParseIntPipe, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { UsuarioAtual } from '../common/decorators/usuario-atual.decorator';
import { UsuarioAutenticado } from '../common/types';
import { CancelarVendaDto } from './dto/cancelar-venda.dto';
import { CriarVendaDto } from './dto/criar-venda.dto';
import { ListarVendasDto } from './dto/listar-vendas.dto';
import { VendasService } from './vendas.service';

@ApiTags('vendas')
@ApiBearerAuth()
@Controller('vendas')
export class VendasController {
  constructor(private readonly service: VendasService) {}

  /** Finaliza a venda do Caixa. Qualquer usuário logado. */
  @Post()
  criar(@Body() dto: CriarVendaDto, @UsuarioAtual() usuario: UsuarioAutenticado) {
    return this.service.criar(dto, usuario.id);
  }

  /** Gerente: todas as vendas. Vendedor: só as próprias. */
  @Get()
  listar(@Query() filtro: ListarVendasDto, @UsuarioAtual() usuario: UsuarioAutenticado) {
    return this.service.listar(filtro, usuario);
  }

  @HttpCode(200)
  @Post(':id/cancelar')
  cancelar(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: CancelarVendaDto,
    @UsuarioAtual() usuario: UsuarioAutenticado,
  ) {
    return this.service.cancelar(id, dto, usuario);
  }
}
