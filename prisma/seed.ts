// Dados iniciais para desenvolvimento (espelha o "banco" de exemplo do front v6).
// Rodar: npx prisma db seed   (senha de todos os usuários de teste: 123456 — troque em produção)
import { PrismaClient, Perfil } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

const dias = (n: number): Date => {
  const d = new Date();
  d.setUTCHours(0, 0, 0, 0);
  d.setUTCDate(d.getUTCDate() + n);
  return d;
};

async function main() {
  const categorias = ['Mercearia', 'Bebidas', 'Produto de Limpeza', 'Laticínios', 'Hortifruti', 'Padaria', 'Outros'];
  for (const nome of categorias) {
    await prisma.categoria.upsert({ where: { nome }, update: {}, create: { nome } });
  }

  await prisma.configuracao.upsert({ where: { id: 1 }, update: {}, create: { id: 1 } });

  const senhaHash = await bcrypt.hash('123456', 10);
  const usuarios: { nome: string; email: string; perfil: Perfil; ativo: boolean }[] = [
    { nome: 'Peter Parker', email: 'peter@emporio.com', perfil: Perfil.GERENTE, ativo: true },
    { nome: 'Yelena Belova', email: 'yelena@emporio.com', perfil: Perfil.VENDEDOR, ativo: true },
    { nome: 'Stephen Strange', email: 'stephen@emporio.com', perfil: Perfil.VENDEDOR, ativo: false },
  ];
  for (const u of usuarios) {
    await prisma.usuario.upsert({ where: { email: u.email }, update: {}, create: { ...u, senhaHash } });
  }

  const cats = await prisma.categoria.findMany();
  const idDaCategoria = new Map<string, number>(cats.map((c) => [c.nome, c.id] as [string, number]));

  // [nome, categoria, código, mínimo (null = padrão), quantidade, custo, preço de venda, validade em dias]
  const produtos: [string, string, string, number | null, number, number, number, number | null][] = [
    ['Sabão em Pó 1kg', 'Produto de Limpeza', '7891000100158', 10, 5, 11.64, 12.0, null],
    ['Feijão Carioca 1kg', 'Mercearia', '7891000100110', 10, 4, 8.01, 8.9, null],
    ['Café Torrado 500g', 'Mercearia', '7891000100127', null, 10, 19.0, 20.0, null],
    ['Refrigerante Cola 2L', 'Bebidas', '7891000100134', 15, 11, 8.5, 10.0, null],
    ['Refrigerante Guaraná 2L', 'Bebidas', '7891000100141', null, 21, 7.6, 9.5, null],
    ['Arroz 5Kg', 'Mercearia', '7891000100103', null, 40, 4.7, 5.6, null],
    ['Leite Integral 1L', 'Laticínios', '7891000100165', null, 12, 4.3, 5.2, 2],
    ['Iogurte Natural 170g', 'Laticínios', '7891000100172', null, 18, 2.6, 3.4, 3],
    ['Queijo Mussarela 500g', 'Laticínios', '7891000100189', null, 6, 20.0, 24.9, 7],
    ['Água 1,5L', 'Bebidas', '7891000100196', null, 60, 1.7, 2.5, null],
    ['Suco Laranja 1L', 'Bebidas', '7891000100202', null, 25, 6.0, 7.8, null],
  ];
  for (const [nome, cat, codigo, estoqueMinimo, quantidade, precoCusto, precoVenda, val] of produtos) {
    const categoriaId = idDaCategoria.get(cat);
    if (!categoriaId) throw new Error(`Categoria inexistente: ${cat}`);
    await prisma.produto.upsert({
      where: { codigo },
      update: {},
      create: {
        codigo,
        nome,
        categoriaId,
        estoqueMinimo,
        quantidade,
        precoCusto,
        precoVenda,
        validade: val === null ? null : dias(val),
      },
    });
  }
  console.log('Seed concluído.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
