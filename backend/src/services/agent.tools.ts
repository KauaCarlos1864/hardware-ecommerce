import { FunctionDeclaration, Type } from '@google/genai';
import { z } from 'zod';

// 1. Schemas Zod (validação real no backend)
export const searchProductsSchema = z.object({
  query: z.string().min(1).optional(),
  category: z.string().min(1).optional(),
  maxPrice: z.number().positive().optional(),
  limit: z.number().int().min(1).max(20).default(5),
});

export const manageCartSchema = z.object({
  action: z.enum(['add', 'remove', 'update']),
  productId: z.number().int().positive(),
  quantity: z.number().int().min(1).max(50).optional(),
});

// 2. Declarações no formato que o Gemini entende
export const ecommerceToolDeclarations: FunctionDeclaration[] = [
  {
    name: 'search_products',
    description:
      'Busca peças de hardware no catálogo da loja por palavra-chave, categoria ou preço máximo.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        query: {
          type: Type.STRING,
          description: 'Termo de busca no nome ou descrição do produto (ex: RTX, Ryzen, SSD, DDR5).',
        },
        category: {
          type: Type.STRING,
          description:
            'Categoria do produto (ex: processadores, placas-mae, placas-de-video, memorias, armazenamento, fontes).',
        },
        maxPrice: {
          type: Type.NUMBER,
          description: 'Preço máximo em reais (ex: 2100).',
        },
        limit: {
          type: Type.NUMBER,
          description: 'Quantidade máxima de produtos para retornar (padrão 5).',
        },
      },
    },
  },
  {
    name: 'manage_cart',
    description:
      'Adiciona, remove ou atualiza a quantidade de um produto no carrinho do usuário logado.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        action: {
          type: Type.STRING,
          description: 'Ação desejada: "add", "remove" ou "update".',
        },
        productId: {
          type: Type.NUMBER,
          description: 'ID numérico exato do produto no banco de dados.',
        },
        quantity: {
          type: Type.NUMBER,
          description: 'Quantidade desejada (obrigatória para "add" e "update").',
        },
      },
      required: ['action', 'productId'],
    },
  },
  {
  name: 'check_compatibility',
  description:
    'Verifica se um produto (ex: processador, placa-mãe ou memória RAM) é tecnicamente compatível (socket e memory_type) com os itens já presentes no carrinho do usuário. SEMPRE chame esta tool antes de adicionar processadores, placas-mãe ou memórias ao carrinho.',
  parameters: {
    type: Type.OBJECT,
    properties: {
      productId: {
        type: Type.INTEGER,
        description: 'ID do produto que será verificado contra o carrinho.',
      },
    },
    required: ['productId'],
  },
}
];
