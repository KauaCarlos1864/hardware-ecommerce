"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ecommerceToolDeclarations = exports.manageCartSchema = exports.searchProductsSchema = void 0;
const genai_1 = require("@google/genai");
const zod_1 = require("zod");
// 1. Schemas Zod (validação real no backend)
exports.searchProductsSchema = zod_1.z.object({
    query: zod_1.z.string().min(1).optional(),
    category: zod_1.z.string().min(1).optional(),
    maxPrice: zod_1.z.number().positive().optional(),
    limit: zod_1.z.number().int().min(1).max(20).default(5),
});
exports.manageCartSchema = zod_1.z.object({
    action: zod_1.z.enum(['add', 'remove', 'update']),
    productId: zod_1.z.number().int().positive(),
    quantity: zod_1.z.number().int().min(1).max(50).optional(),
});
// 2. Declarações no formato que o Gemini entende
exports.ecommerceToolDeclarations = [
    {
        name: 'search_products',
        description: 'Busca peças de hardware no catálogo da loja por palavra-chave, categoria ou preço máximo.',
        parameters: {
            type: genai_1.Type.OBJECT,
            properties: {
                query: {
                    type: genai_1.Type.STRING,
                    description: 'Termo de busca no nome ou descrição do produto (ex: RTX, Ryzen, SSD, DDR5).',
                },
                category: {
                    type: genai_1.Type.STRING,
                    description: 'Categoria do produto (ex: processadores, placas-mae, placas-de-video, memorias, armazenamento, fontes).',
                },
                maxPrice: {
                    type: genai_1.Type.NUMBER,
                    description: 'Preço máximo em reais (ex: 2100).',
                },
                limit: {
                    type: genai_1.Type.NUMBER,
                    description: 'Quantidade máxima de produtos para retornar (padrão 5).',
                },
            },
        },
    },
    {
        name: 'manage_cart',
        description: 'Adiciona, remove ou atualiza a quantidade de um produto no carrinho do usuário logado.',
        parameters: {
            type: genai_1.Type.OBJECT,
            properties: {
                action: {
                    type: genai_1.Type.STRING,
                    description: 'Ação desejada: "add", "remove" ou "update".',
                },
                productId: {
                    type: genai_1.Type.NUMBER,
                    description: 'ID numérico exato do produto no banco de dados.',
                },
                quantity: {
                    type: genai_1.Type.NUMBER,
                    description: 'Quantidade desejada (obrigatória para "add" e "update").',
                },
            },
            required: ['action', 'productId'],
        },
    },
    {
        name: 'check_compatibility',
        description: 'Verifica se um produto (ex: processador, placa-mãe ou memória RAM) é tecnicamente compatível (socket e memory_type) com os itens já presentes no carrinho do usuário. SEMPRE chame esta tool antes de adicionar processadores, placas-mãe ou memórias ao carrinho.',
        parameters: {
            type: genai_1.Type.OBJECT,
            properties: {
                productId: {
                    type: genai_1.Type.INTEGER,
                    description: 'ID do produto que será verificado contra o carrinho.',
                },
            },
            required: ['productId'],
        },
    }
];
//# sourceMappingURL=agent.tools.js.map