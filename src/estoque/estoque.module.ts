import { Module } from '@nestjs/common';
import { ProdutosModule } from '../produtos/produtos.module';
import { EstoqueController } from './estoque.controller';
import { EstoqueService } from './estoque.service';

@Module({
  imports: [ProdutosModule],
  controllers: [EstoqueController],
  providers: [EstoqueService],
})
export class EstoqueModule {}
