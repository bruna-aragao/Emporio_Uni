import { Module } from '@nestjs/common';
import { ProdutosModule } from '../produtos/produtos.module';
import { RelatoriosController } from './relatorios.controller';
import { RelatoriosService } from './relatorios.service';

@Module({
  imports: [ProdutosModule], // estoque baixo e validade próxima vêm do ProdutosService
  controllers: [RelatoriosController],
  providers: [RelatoriosService],
})
export class RelatoriosModule {}
