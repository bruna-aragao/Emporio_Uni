import { Body, Controller, Get, Param, ParseIntPipe, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Perfil } from '@prisma/client';
import { Roles } from '../common/decorators/roles.decorator';
import { AtualizarProdutoDto } from './dto/atualizar-produto.dto';
import { CriarProdutoDto } from './dto/criar-produto.dto';
import { ListarProdutosDto } from './dto/listar-produtos.dto';
import { ProdutosService } from './produtos.service';

@ApiTags('produtos')
@ApiBearerAuth()
@Controller('produtos')
export class ProdutosController {
  constructor(private readonly service: ProdutosService) {}

  /** Usada pelo Estoque (listagem/filtros) e pelo Caixa (busca por nome ou código). */
  @Get()
  listar(@Query() filtro: ListarProdutosDto) {
    return this.service.listar(filtro);
  }

  @Get(':id')
  obter(@Param('id', ParseIntPipe) id: number) {
    return this.service.obter(id);
  }

  @Roles(Perfil.GERENTE)
  @Post()
  criar(@Body() dto: CriarProdutoDto) {
    return this.service.criar(dto);
  }

  @Roles(Perfil.GERENTE)
  @Patch(':id')
  atualizar(@Param('id', ParseIntPipe) id: number, @Body() dto: AtualizarProdutoDto) {
    return this.service.atualizar(id, dto);
  }
}
