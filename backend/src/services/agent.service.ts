import { Content, GoogleGenAI, Part } from '@google/genai';
import {
  ecommerceToolDeclarations,
  manageCartSchema,
  searchProductsSchema,
} from './agent.tools';

export interface EcommerceServices {
  searchProducts: (params: {
    query?: string;
    category?: string;
    maxPrice?: number;
    limit: number;
  }) => Promise<Array<{ id: number; name: string; price: number; stockQty: number; category: string }>>;

  manageCart: (
    userId: number,
    params: { action: 'add' | 'remove' | 'update'; productId: number; quantity?: number }
  ) => Promise<{ success: boolean; message: string; cartTotal?: number }>;

  checkCompatibility: (
    userId: number,
    productId: number
  ) => Promise<{ compatible: boolean; conflicts?: string[]; message?: string; reason?: string }>;
}

const SYSTEM_INSTRUCTION = `
Você é o Personal Shopper virtual do nosso E-commerce de Hardware.
Regras estritas:
1. Nunca invente produtos, preços, IDs ou disponibilidade de estoque. Sempre consulte "search_products".
2. Antes de adicionar um item ao carrinho, tenha certeza do "productId" exato retornado por "search_products".
3. Antes de adicionar qualquer processador, placa-mãe ou memória RAM ao carrinho com "manage_cart", você DEVE chamar "check_compatibility" com o "productId" desejado. Se retornar "compatible: false", NÃO adicione o item e explique claramente o conflito ao usuário.
4. Ao executar "manage_cart", informe ao usuário de forma clara o que foi alterado.
5. Responda sempre em português, de forma direta, educada e objetiva.
`.trim();

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
const MAX_STEPS = 5;

const FALLBACK_MODELS = [
  process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite',
  'gemini-3.5-flash-lite',
];


async function generateWithFallback(
  contents: Content[],
  systemInstruction: string,
  tools: { functionDeclarations: typeof ecommerceToolDeclarations }[]
) {
  let lastError: unknown;

  for (const model of FALLBACK_MODELS) {
    // Tenta até 2 vezes em cada modelo
    for (let attempt = 1; attempt <= 2; attempt++) {
      try {
        return await ai.models.generateContent({
          model,
          contents,
          config: {
            systemInstruction,
            temperature: 0.2,
            tools,
          },
        });
      } catch (err) {
        lastError = err;
        const msg = err instanceof Error ? err.message : String(err);
        const isOverloaded = msg.includes('503') || msg.includes('UNAVAILABLE');

        // Se não for erro de sobrecarga, não adianta repetir
        if (!isOverloaded) throw err;

        console.warn(`[Agent] Modelo ${model} indisponível (tentativa ${attempt}). Aguardando...`);
        await new Promise((resolve) => setTimeout(resolve, 1000 * attempt));
      }
    }
  }

  throw lastError;
}

export async function runEcommerceAgent(params: {
  userId: number;
  userMessage: string;
  history: Content[];
  services: EcommerceServices;
}) {
  const { userId, userMessage, history, services } = params;

  const contents: Content[] = [
    ...history,
    { role: 'user', parts: [{ text: userMessage }] },
  ];

  let cartUpdated = false;
  const executedActions: string[] = [];

  for (let step = 0; step < MAX_STEPS; step++) {
    const response = await generateWithFallback(
      contents,
      SYSTEM_INSTRUCTION,
      [{ functionDeclarations: ecommerceToolDeclarations }]
    );

    const functionCalls = response.functionCalls;

    if (!functionCalls || functionCalls.length === 0) {
      return {
        reply: response.text ?? 'Não consegui formular uma resposta agora.',
        cartUpdated,
        executedActions,
      };
    }

    const modelContent = response.candidates?.[0]?.content;
    if (modelContent) {
      contents.push(modelContent);
    }

    const functionResponseParts: Part[] = [];

    for (const call of functionCalls) {
      let result: Record<string, unknown>;

      try {
        if (call.name === 'search_products') {
          const parsed = searchProductsSchema.parse(call.args ?? {});
          const products = await services.searchProducts(parsed);
          executedActions.push('search_products');
          result = { products, count: products.length };
        } else if (call.name === 'check_compatibility') {
          const productId = Number(call.args?.productId);
          if (!Number.isInteger(productId) || productId <= 0) {
            throw new Error('productId inválido para verificação de compatibilidade.');
          }
          const compatResult = await services.checkCompatibility(userId, productId);
          executedActions.push(`check_compatibility:${productId}`);
          result = compatResult;
        } else if (call.name === 'manage_cart') {
          const parsed = manageCartSchema.parse(call.args ?? {});
          const cartResult = await services.manageCart(userId, parsed);
          if (cartResult.success) {
            cartUpdated = true;
          }
          executedActions.push(`manage_cart:${parsed.action}`);
          result = cartResult;
        } else {
          result = { error: `Ferramenta desconhecida: ${call.name}` };
        }
      } catch (err) {
        result = {
          error: err instanceof Error ? err.message : 'Erro ao executar ferramenta.',
        };
      }

      functionResponseParts.push({
        functionResponse: {
          name: call.name,
          response: result,
        },
      });
    }

    contents.push({
      role: 'user',
      parts: functionResponseParts,
    });
  }

  return {
    reply:
      'Executei várias etapas para atender seu pedido, mas atingi o limite de tentativas. Pode reformular a solicitação?',
    cartUpdated,
    executedActions,
  };
}
