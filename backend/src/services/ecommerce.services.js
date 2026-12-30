"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ecommerceServices = void 0;
exports.getAgentHistory = getAgentHistory;
exports.saveAgentMessage = saveAgentMessage;
exports.clearAgentHistory = clearAgentHistory;
const db_1 = require("../db");
const agent_service_1 = require("./agent.service");
const genai_1 = require("@google/genai");
// Busca as últimas N mensagens em ordem cronológica para o Gemini
async function getAgentHistory(userId, limit = 10) {
    const result = await db_1.pool.query(`SELECT role, content
     FROM (
       SELECT id, role, content
       FROM agent_messages
       WHERE user_id = $1
       ORDER BY id DESC
       LIMIT $2
     ) sub
     ORDER BY id ASC`, [userId, limit]);
    return result.rows.map((row) => ({
        role: row.role,
        parts: [{ text: row.content }],
    }));
}
// Salva uma nova mensagem (do usuário ou do modelo) no banco
async function saveAgentMessage(userId, role, content) {
    await db_1.pool.query(`INSERT INTO agent_messages (user_id, role, content)
     VALUES ($1, $2, $3)`, [userId, role, content]);
}
// Apaga todo o histórico de conversa de um usuário no banco
async function clearAgentHistory(userId) {
    await db_1.pool.query('DELETE FROM agent_messages WHERE user_id = $1', [userId]);
}
async function getOrCreateCartId(userId) {
    const existing = await db_1.pool.query('SELECT id FROM carts WHERE user_id = $1', [userId]);
    if (existing.rows.length > 0) {
        return existing.rows[0].id;
    }
    const created = await db_1.pool.query('INSERT INTO carts (user_id) VALUES ($1) RETURNING id', [userId]);
    return created.rows[0].id;
}
async function calculateCartTotal(cartId) {
    const res = await db_1.pool.query(`SELECT COALESCE(SUM(p.price * ci.quantity), 0) AS total
     FROM cart_items ci
     JOIN products p ON p.id = ci.product_id
     WHERE ci.cart_id = $1`, [cartId]);
    return Number(res.rows[0].total);
}
exports.ecommerceServices = {
    async searchProducts({ query, category, maxPrice, limit }) {
        const conditions = [];
        const values = [];
        if (query) {
            values.push(`%${query}%`);
            conditions.push(`(name ILIKE $${values.length} OR description ILIKE $${values.length})`);
        }
        if (category) {
            values.push(`%${category}%`);
            conditions.push(`category ILIKE $${values.length}`);
        }
        if (typeof maxPrice === 'number') {
            values.push(maxPrice);
            conditions.push(`price <= $${values.length}`);
        }
        const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
        values.push(limit);
        const sql = `
      SELECT id, name, price::float AS price, stock_qty AS "stockQty", category, attributes
      FROM products
      ${whereClause}
      ORDER BY price ASC
      LIMIT $${values.length}
    `;
        const result = await db_1.pool.query(sql, values);
        return result.rows;
    },
    async manageCart(userId, { action, productId, quantity }) {
        const productRes = await db_1.pool.query('SELECT id, name, price::float AS price, stock_qty FROM products WHERE id = $1', [productId]);
        if (productRes.rows.length === 0) {
            return { success: false, message: `Produto ID ${productId} não encontrado.` };
        }
        const product = productRes.rows[0];
        const cartId = await getOrCreateCartId(userId);
        if (action === 'remove') {
            await db_1.pool.query('DELETE FROM cart_items WHERE cart_id = $1 AND product_id = $2', [cartId, productId]);
            const cartTotal = await calculateCartTotal(cartId);
            return {
                success: true,
                message: `${product.name} removido do carrinho.`,
                cartTotal,
            };
        }
        const qty = quantity ?? 1;
        if (qty > product.stock_qty) {
            return {
                success: false,
                message: `Estoque insuficiente para ${product.name}. Disponível: ${product.stock_qty}.`,
            };
        }
        if (action === 'add') {
            await db_1.pool.query(`INSERT INTO cart_items (cart_id, product_id, quantity)
         VALUES ($1, $2, $3)
         ON CONFLICT (cart_id, product_id)
         DO UPDATE SET quantity = LEAST(cart_items.quantity + EXCLUDED.quantity, $4)`, [cartId, productId, qty, product.stock_qty]);
        }
        else if (action === 'update') {
            await db_1.pool.query(`INSERT INTO cart_items (cart_id, product_id, quantity)
         VALUES ($1, $2, $3)
         ON CONFLICT (cart_id, product_id)
         DO UPDATE SET quantity = EXCLUDED.quantity`, [cartId, productId, qty]);
        }
        const cartTotal = await calculateCartTotal(cartId);
        return {
            success: true,
            message: `Carrinho atualizado com ${qty}x ${product.name}.`,
            cartTotal,
        };
    },
    async checkCompatibility(userId, productId) {
        // 1. Busca o produto alvo
        const targetRes = await db_1.pool.query('SELECT id, name, category, attributes FROM products WHERE id = $1', [productId]);
        if (targetRes.rows.length === 0) {
            return { compatible: false, reason: `Produto ID ${productId} não encontrado.` };
        }
        const target = targetRes.rows[0];
        const targetAttrs = target.attributes || {};
        // 2. Busca os itens que já estão no carrinho do usuário
        const cartRes = await db_1.pool.query(`SELECT p.id, p.name, p.category, p.attributes
       FROM carts c
       JOIN cart_items ci ON ci.cart_id = c.id
       JOIN products p ON p.id = ci.product_id
       WHERE c.user_id = $1`, [userId]);
        const conflicts = [];
        // 3. Cruza socket e memory_type com cada item já presente no carrinho
        for (const item of cartRes.rows) {
            if (item.id === target.id)
                continue;
            const itemAttrs = item.attributes || {};
            if (targetAttrs.socket && itemAttrs.socket && targetAttrs.socket !== itemAttrs.socket) {
                conflicts.push(`Socket incompatível: "${target.name}" usa ${targetAttrs.socket}, mas "${item.name}" no carrinho usa ${itemAttrs.socket}.`);
            }
            if (targetAttrs.memory_type &&
                itemAttrs.memory_type &&
                targetAttrs.memory_type !== itemAttrs.memory_type) {
                conflicts.push(`Memória incompatível: "${target.name}" usa ${targetAttrs.memory_type}, mas "${item.name}" no carrinho usa ${itemAttrs.memory_type}.`);
            }
        }
        if (conflicts.length > 0) {
            return {
                compatible: false,
                conflicts,
                message: conflicts.join(' '),
            };
        }
        return {
            compatible: true,
            conflicts: [],
            message: `"${target.name}" é compatível com os itens atuais do carrinho.`,
        };
    },
};
//# sourceMappingURL=ecommerce.services.js.map