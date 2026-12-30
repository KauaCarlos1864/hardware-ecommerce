"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
require("dotenv/config");
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const db_1 = require("./db");
const agent_service_1 = require("./services/agent.service");
const ecommerce_services_1 = require("./services/ecommerce.services");
const auth_middleware_1 = require("./middlewares/auth.middleware");
const app = (0, express_1.default)();
app.use((0, cors_1.default)());
app.use(express_1.default.json());
const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret-change-me';
// --- Helper simples de estimativa de prazo por CEP ---
function estimateDeliveryDaysByCep(rawCep) {
    const digits = rawCep.replace(/\D/g, '');
    if (digits.startsWith('0'))
        return 2; // Grande SP
    if (digits.startsWith('1'))
        return 4; // Interior SP
    if (digits.startsWith('2') || digits.startsWith('3'))
        return 5; // RJ / ES / MG
    if (digits.startsWith('8') || digits.startsWith('9'))
        return 6; // Sul
    return 8; // Demais regiões
}
// --- Rotas de Autenticação (Públicas) ---
app.post('/api/auth/register', async (req, res) => {
    try {
        const { name, email, password } = req.body;
        if (!name || !email || !password) {
            return res.status(400).json({ error: 'Preencha nome, e-mail e senha.' });
        }
        if (String(password).length < 6) {
            return res.status(400).json({ error: 'A senha deve ter pelo menos 6 caracteres.' });
        }
        const existing = await db_1.pool.query('SELECT id FROM users WHERE email = $1', [email]);
        if (existing.rows.length > 0) {
            return res.status(409).json({ error: 'Este e-mail já está cadastrado.' });
        }
        const passwordHash = await bcryptjs_1.default.hash(password, 10);
        const created = await db_1.pool.query(`INSERT INTO users (name, email, password_hash)
       VALUES ($1, $2, $3)
       RETURNING id, name, email, avatar_url AS "avatarUrl", bio`, [name, email, passwordHash]);
        const user = created.rows[0];
        const token = jsonwebtoken_1.default.sign({ userId: user.id }, JWT_SECRET, { expiresIn: '7d' });
        return res.status(201).json({ token, user });
    }
    catch (err) {
        console.error('Erro no cadastro:', err);
        return res.status(500).json({ error: 'Erro interno ao cadastrar usuário.' });
    }
});
app.post('/api/auth/login', async (req, res) => {
    try {
        const { email, password } = req.body;
        if (!email || !password) {
            return res.status(400).json({ error: 'Informe e-mail e senha.' });
        }
        const result = await db_1.pool.query(`SELECT id, name, email, password_hash, avatar_url AS "avatarUrl", bio
       FROM users
       WHERE email = $1`, [email]);
        if (result.rows.length === 0) {
            return res.status(401).json({ error: 'Credenciais inválidas.' });
        }
        const user = result.rows[0];
        const passwordMatch = await bcryptjs_1.default.compare(password, user.password_hash);
        if (!passwordMatch) {
            return res.status(401).json({ error: 'Credenciais inválidas.' });
        }
        const token = jsonwebtoken_1.default.sign({ userId: user.id }, JWT_SECRET, { expiresIn: '7d' });
        return res.json({
            token,
            user: {
                id: user.id,
                name: user.name,
                email: user.email,
                avatarUrl: user.avatarUrl,
                bio: user.bio,
            },
        });
    }
    catch (err) {
        console.error('Erro no login:', err);
        return res.status(500).json({ error: 'Erro interno ao fazer login.' });
    }
});
// --- Catálogo e Avaliações (Públicas) ---
app.get('/api/products', async (_req, res) => {
    try {
        const result = await db_1.pool.query(`
      SELECT
        p.id,
        p.name,
        p.slug,
        p.description,
        p.price::float AS price,
        p.stock_qty AS "stockQty",
        p.sold_count AS "soldCount",
        p.category,
        p.attributes,
        p.image_url AS "imageUrl",
        COALESCE(ROUND(AVG(r.rating)::numeric, 1), 0)::float AS "avgRating",
        COUNT(r.id)::int AS "reviewCount"
      FROM products p
      LEFT JOIN product_reviews r ON r.product_id = p.id
      GROUP BY p.id
      ORDER BY p.id ASC
    `);
        return res.json(result.rows);
    }
    catch (err) {
        console.error('Erro ao buscar produtos:', err);
        return res.status(500).json({ error: 'Erro interno ao carregar produtos.' });
    }
});
app.get('/api/products/:id/reviews', async (req, res) => {
    try {
        const productId = Number(req.params.id);
        if (!Number.isInteger(productId) || productId <= 0) {
            return res.status(400).json({ error: 'ID de produto inválido.' });
        }
        const result = await db_1.pool.query(`SELECT r.id, r.rating::float AS rating, r.comment, r.created_at AS "createdAt", u.name AS "userName"
       FROM product_reviews r
       JOIN users u ON u.id = r.user_id
       WHERE r.product_id = $1
       ORDER BY r.created_at DESC`, [productId]);
        return res.json(result.rows);
    }
    catch (err) {
        console.error('Erro ao buscar avaliações:', err);
        return res.status(500).json({ error: 'Erro interno ao carregar avaliações.' });
    }
});
// --- Rotas Protegidas (Exigem JWT) ---
app.get('/api/profile', auth_middleware_1.authMiddleware, async (req, res) => {
    try {
        const userId = req.userId;
        const result = await db_1.pool.query(`SELECT id, name, email, avatar_url AS "avatarUrl", bio
       FROM users
       WHERE id = $1`, [userId]);
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Usuário não encontrado.' });
        }
        return res.json(result.rows[0]);
    }
    catch (err) {
        console.error('Erro ao buscar perfil:', err);
        return res.status(500).json({ error: 'Erro interno ao carregar perfil.' });
    }
});
app.patch('/api/profile', auth_middleware_1.authMiddleware, async (req, res) => {
    try {
        const userId = req.userId;
        const { name, avatarUrl, bio } = req.body;
        if (!name || typeof name !== 'string' || name.trim().length < 2) {
            return res
                .status(400)
                .json({ error: 'Informe um nome válido (mínimo 2 caracteres).' });
        }
        const result = await db_1.pool.query(`UPDATE users
       SET name = $1,
           avatar_url = $2,
           bio = $3
       WHERE id = $4
       RETURNING id, name, email, avatar_url AS "avatarUrl", bio`, [
            name.trim(),
            typeof avatarUrl === 'string' && avatarUrl.trim() ? avatarUrl.trim() : null,
            typeof bio === 'string' && bio.trim() ? bio.trim() : null,
            userId,
        ]);
        return res.json(result.rows[0]);
    }
    catch (err) {
        console.error('Erro ao atualizar perfil:', err);
        return res.status(500).json({ error: 'Erro interno ao atualizar perfil.' });
    }
});
app.post('/api/products/:id/reviews', auth_middleware_1.authMiddleware, async (req, res) => {
    try {
        const productId = Number(req.params.id);
        const userId = req.userId;
        const { rating, comment } = req.body;
        if (!Number.isInteger(productId) || productId <= 0) {
            return res.status(400).json({ error: 'ID de produto inválido.' });
        }
        const numericRating = Number(rating);
        if (!Number.isFinite(numericRating) ||
            numericRating < 0.5 ||
            numericRating > 5 ||
            Math.round(numericRating * 10) % 5 !== 0) {
            return res
                .status(400)
                .json({ error: 'A nota deve ser entre 0.5 e 5.0 (em passos de 0.5).' });
        }
        await db_1.pool.query(`INSERT INTO product_reviews (product_id, user_id, rating, comment)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (product_id, user_id)
       DO UPDATE SET rating = EXCLUDED.rating, comment = EXCLUDED.comment, created_at = CURRENT_TIMESTAMP`, [
            productId,
            userId,
            numericRating,
            typeof comment === 'string' && comment.trim() ? comment.trim() : null,
        ]);
        return res.status(201).json({ success: true });
    }
    catch (err) {
        console.error('Erro ao salvar avaliação:', err);
        return res.status(500).json({ error: 'Erro interno ao salvar avaliação.' });
    }
});
app.get('/api/cart', auth_middleware_1.authMiddleware, async (req, res) => {
    const userId = req.userId;
    const result = await db_1.pool.query(`SELECT p.id AS "productId", p.name, p.price::float AS price, ci.quantity, (p.price * ci.quantity)::float AS subtotal
     FROM carts c
     JOIN cart_items ci ON ci.cart_id = c.id
     JOIN products p ON p.id = ci.product_id
     WHERE c.user_id = $1`, [userId]);
    const total = result.rows.reduce((acc, item) => acc + item.subtotal, 0);
    res.json({ items: result.rows, total });
});
app.post('/api/cart/items', auth_middleware_1.authMiddleware, async (req, res) => {
    try {
        const userId = req.userId;
        const productId = Number(req.body.productId);
        const quantity = Number(req.body.quantity ?? 1);
        if (!Number.isInteger(productId) || productId <= 0) {
            return res.status(400).json({ error: 'ID de produto inválido.' });
        }
        if (!Number.isInteger(quantity) || quantity <= 0) {
            return res.status(400).json({ error: 'Quantidade deve ser um inteiro positivo.' });
        }
        const cartRes = await db_1.pool.query(`INSERT INTO carts (user_id)
       VALUES ($1)
       ON CONFLICT (user_id) DO UPDATE SET user_id = EXCLUDED.user_id
       RETURNING id`, [userId]);
        const cartId = cartRes.rows[0].id;
        const prodRes = await db_1.pool.query('SELECT stock_qty FROM products WHERE id = $1', [productId]);
        if (prodRes.rows.length === 0) {
            return res.status(404).json({ error: 'Produto não encontrado.' });
        }
        const stockQty = prodRes.rows[0].stock_qty;
        const existingRes = await db_1.pool.query('SELECT quantity FROM cart_items WHERE cart_id = $1 AND product_id = $2', [cartId, productId]);
        const currentQty = existingRes.rows[0]?.quantity ?? 0;
        const newQty = Math.min(currentQty + quantity, stockQty);
        if (newQty <= 0) {
            return res.status(400).json({ error: 'Produto sem estoque disponível.' });
        }
        await db_1.pool.query(`INSERT INTO cart_items (cart_id, product_id, quantity)
       VALUES ($1, $2, $3)
       ON CONFLICT (cart_id, product_id)
       DO UPDATE SET quantity = $3`, [cartId, productId, newQty]);
        return res.status(201).json({ success: true, quantity: newQty });
    }
    catch (err) {
        console.error('Erro ao adicionar ao carrinho:', err);
        return res.status(500).json({ error: 'Erro interno ao adicionar item ao carrinho.' });
    }
});
app.patch('/api/cart/items/:productId', auth_middleware_1.authMiddleware, async (req, res) => {
    try {
        const userId = req.userId;
        const productId = Number(req.params.productId);
        const quantity = Number(req.body.quantity);
        if (!Number.isInteger(productId) || productId <= 0) {
            return res.status(400).json({ error: 'ID de produto inválido.' });
        }
        if (!Number.isInteger(quantity)) {
            return res.status(400).json({ error: 'Quantidade inválida.' });
        }
        const cartRes = await db_1.pool.query('SELECT id FROM carts WHERE user_id = $1', [userId]);
        if (cartRes.rows.length === 0) {
            return res.status(404).json({ error: 'Carrinho não encontrado.' });
        }
        const cartId = cartRes.rows[0].id;
        if (quantity <= 0) {
            await db_1.pool.query('DELETE FROM cart_items WHERE cart_id = $1 AND product_id = $2', [cartId, productId]);
            return res.json({ success: true, removed: true });
        }
        const prodRes = await db_1.pool.query('SELECT stock_qty FROM products WHERE id = $1', [productId]);
        if (prodRes.rows.length === 0) {
            return res.status(404).json({ error: 'Produto não encontrado.' });
        }
        const finalQty = Math.min(quantity, prodRes.rows[0].stock_qty);
        await db_1.pool.query(`UPDATE cart_items
       SET quantity = $3
       WHERE cart_id = $1 AND product_id = $2`, [cartId, productId, finalQty]);
        return res.json({ success: true, quantity: finalQty });
    }
    catch (err) {
        console.error('Erro ao atualizar quantidade:', err);
        return res.status(500).json({ error: 'Erro interno ao atualizar carrinho.' });
    }
});
app.delete('/api/cart/items/:productId', auth_middleware_1.authMiddleware, async (req, res) => {
    try {
        const userId = req.userId;
        const productId = Number(req.params.productId);
        if (!Number.isInteger(productId) || productId <= 0) {
            return res.status(400).json({ error: 'ID de produto inválido.' });
        }
        const cartRes = await db_1.pool.query('SELECT id FROM carts WHERE user_id = $1', [userId]);
        if (cartRes.rows.length === 0) {
            return res.json({ success: true });
        }
        const cartId = cartRes.rows[0].id;
        await db_1.pool.query('DELETE FROM cart_items WHERE cart_id = $1 AND product_id = $2', [cartId, productId]);
        return res.json({ success: true });
    }
    catch (err) {
        console.error('Erro ao remover item:', err);
        return res.status(500).json({ error: 'Erro interno ao remover item do carrinho.' });
    }
});
// --- Rotas de Pedidos (Checkout) ---
app.post('/api/orders', auth_middleware_1.authMiddleware, async (req, res) => {
    const userId = req.userId;
    const { shippingCep, shippingCity, shippingState, shippingAddress } = req.body ?? {};
    const cepDigits = typeof shippingCep === 'string' ? shippingCep.replace(/\D/g, '') : '';
    if (cepDigits.length !== 8) {
        return res.status(400).json({ error: 'Informe um CEP válido com 8 dígitos.' });
    }
    const formattedCep = `${cepDigits.slice(0, 5)}-${cepDigits.slice(5)}`;
    const client = await db_1.pool.connect();
    try {
        await client.query('BEGIN');
        // Busca os itens do carrinho travando as linhas de products (evita corrida de estoque)
        const cartRes = await client.query(`SELECT
         c.id AS "cartId",
         ci.product_id AS "productId",
         ci.quantity,
         p.name,
         p.price::float AS price,
         p.stock_qty AS "stockQty"
       FROM carts c
       JOIN cart_items ci ON ci.cart_id = c.id
       JOIN products p ON p.id = ci.product_id
       WHERE c.user_id = $1
       FOR UPDATE OF p`, [userId]);
        if (cartRes.rows.length === 0) {
            await client.query('ROLLBACK');
            return res.status(400).json({ error: 'Seu carrinho está vazio.' });
        }
        // Valida estoque de cada item
        for (const item of cartRes.rows) {
            if (item.quantity > item.stockQty) {
                await client.query('ROLLBACK');
                return res.status(400).json({
                    error: `Estoque insuficiente para "${item.name}". Disponível: ${item.stockQty} un.`,
                });
            }
        }
        // Calcula total no servidor (nunca confia em valor vindo do frontend)
        const totalAmount = Number(cartRes.rows
            .reduce((acc, item) => acc + item.price * item.quantity, 0)
            .toFixed(2));
        const estimatedDays = estimateDeliveryDaysByCep(cepDigits);
        const estimatedDate = new Date();
        estimatedDate.setDate(estimatedDate.getDate() + estimatedDays);
        const estimatedDateIso = estimatedDate.toISOString().slice(0, 10);
        // Cria o pedido
        const orderRes = await client.query(`INSERT INTO orders (
         user_id,
         status,
         total_amount,
         shipping_cep,
         shipping_city,
         shipping_state,
         shipping_address,
         estimated_delivery_days,
         estimated_delivery_date
       )
       VALUES ($1, 'confirmed', $2, $3, $4, $5, $6, $7, $8)
       RETURNING
         id,
         status,
         total_amount::float AS "totalAmount",
         shipping_cep AS "shippingCep",
         shipping_city AS "shippingCity",
         shipping_state AS "shippingState",
         shipping_address AS "shippingAddress",
         estimated_delivery_days AS "estimatedDeliveryDays",
         estimated_delivery_date AS "estimatedDeliveryDate",
         created_at AS "createdAt"`, [
            userId,
            totalAmount,
            formattedCep,
            typeof shippingCity === 'string' && shippingCity.trim() ? shippingCity.trim() : null,
            typeof shippingState === 'string' && shippingState.trim()
                ? shippingState.trim().slice(0, 2).toUpperCase()
                : null,
            typeof shippingAddress === 'string' && shippingAddress.trim()
                ? shippingAddress.trim()
                : null,
            estimatedDays,
            estimatedDateIso,
        ]);
        const order = orderRes.rows[0];
        // Insere order_items e atualiza estoque/vendidos em products
        for (const item of cartRes.rows) {
            await client.query(`INSERT INTO order_items (order_id, product_id, quantity, unit_price)
         VALUES ($1, $2, $3, $4)`, [order.id, item.productId, item.quantity, item.price]);
            await client.query(`UPDATE products
         SET stock_qty = stock_qty - $1,
             sold_count = sold_count + $1
         WHERE id = $2`, [item.quantity, item.productId]);
        }
        // Limpa o carrinho do usuário
        const cartId = cartRes.rows[0].cartId;
        await client.query('DELETE FROM cart_items WHERE cart_id = $1', [cartId]);
        await client.query('COMMIT');
        return res.status(201).json({
            order: {
                ...order,
                items: cartRes.rows.map((item) => ({
                    productId: item.productId,
                    name: item.name,
                    quantity: item.quantity,
                    unitPrice: item.price,
                    subtotal: Number((item.price * item.quantity).toFixed(2)),
                })),
            },
        });
    }
    catch (err) {
        await client.query('ROLLBACK');
        console.error('Erro ao finalizar pedido:', err);
        return res.status(500).json({ error: 'Erro interno ao finalizar o pedido.' });
    }
    finally {
        client.release();
    }
});
app.get('/api/orders', auth_middleware_1.authMiddleware, async (req, res) => {
    try {
        const userId = req.userId;
        const ordersRes = await db_1.pool.query(`SELECT
         id,
         status,
         total_amount::float AS "totalAmount",
         shipping_cep AS "shippingCep",
         shipping_city AS "shippingCity",
         shipping_state AS "shippingState",
         shipping_address AS "shippingAddress",
         estimated_delivery_days AS "estimatedDeliveryDays",
         estimated_delivery_date AS "estimatedDeliveryDate",
         created_at AS "createdAt"
       FROM orders
       WHERE user_id = $1
       ORDER BY created_at DESC`, [userId]);
        const itemsRes = await db_1.pool.query(`SELECT
         oi.order_id AS "orderId",
         oi.product_id AS "productId",
         p.name,
         p.image_url AS "imageUrl",
         oi.quantity,
         oi.unit_price::float AS "unitPrice",
         (oi.unit_price * oi.quantity)::float AS subtotal
       FROM order_items oi
       JOIN orders o ON o.id = oi.order_id
       JOIN products p ON p.id = oi.product_id
       WHERE o.user_id = $1
       ORDER BY oi.id ASC`, [userId]);
        const itemsByOrder = new Map();
        for (const item of itemsRes.rows) {
            const list = itemsByOrder.get(item.orderId) ?? [];
            list.push(item);
            itemsByOrder.set(item.orderId, list);
        }
        const orders = ordersRes.rows.map((order) => ({
            ...order,
            items: itemsByOrder.get(order.id) ?? [],
        }));
        return res.json(orders);
    }
    catch (err) {
        console.error('Erro ao listar pedidos:', err);
        return res.status(500).json({ error: 'Erro interno ao carregar pedidos.' });
    }
});
app.get('/api/orders/:id', auth_middleware_1.authMiddleware, async (req, res) => {
    try {
        const userId = req.userId;
        const orderId = Number(req.params.id);
        if (!Number.isInteger(orderId) || orderId <= 0) {
            return res.status(400).json({ error: 'ID de pedido inválido.' });
        }
        const orderRes = await db_1.pool.query(`SELECT
         id,
         status,
         total_amount::float AS "totalAmount",
         shipping_cep AS "shippingCep",
         shipping_city AS "shippingCity",
         shipping_state AS "shippingState",
         shipping_address AS "shippingAddress",
         estimated_delivery_days AS "estimatedDeliveryDays",
         estimated_delivery_date AS "estimatedDeliveryDate",
         created_at AS "createdAt"
       FROM orders
       WHERE id = $1 AND user_id = $2`, [orderId, userId]);
        if (orderRes.rows.length === 0) {
            return res.status(404).json({ error: 'Pedido não encontrado.' });
        }
        const itemsRes = await db_1.pool.query(`SELECT
         oi.product_id AS "productId",
         p.name,
         p.image_url AS "imageUrl",
         oi.quantity,
         oi.unit_price::float AS "unitPrice",
         (oi.unit_price * oi.quantity)::float AS subtotal
       FROM order_items oi
       JOIN products p ON p.id = oi.product_id
       WHERE oi.order_id = $1
       ORDER BY oi.id ASC`, [orderId]);
        return res.json({
            ...orderRes.rows[0],
            items: itemsRes.rows,
        });
    }
    catch (err) {
        console.error('Erro ao buscar pedido:', err);
        return res.status(500).json({ error: 'Erro interno ao carregar pedido.' });
    }
});
// --- Rotas do Agente Personal Shopper ---
app.post('/api/agent/chat', auth_middleware_1.authMiddleware, async (req, res) => {
    try {
        const userId = req.userId;
        const { message } = req.body;
        if (!message || typeof message !== 'string') {
            return res.status(400).json({ error: 'Envie o campo "message" como string.' });
        }
        const history = await (0, ecommerce_services_1.getAgentHistory)(userId, 10);
        const result = await (0, agent_service_1.runEcommerceAgent)({
            userId,
            userMessage: message,
            history,
            services: ecommerce_services_1.ecommerceServices,
        });
        await (0, ecommerce_services_1.saveAgentMessage)(userId, 'user', message);
        await (0, ecommerce_services_1.saveAgentMessage)(userId, 'model', result.reply);
        return res.json(result);
    }
    catch (err) {
        console.error('Erro no agente:', err);
        const rawMsg = err instanceof Error ? err.message : '';
        const is503 = rawMsg.includes('503') || rawMsg.includes('UNAVAILABLE');
        return res.status(is503 ? 503 : 500).json({
            error: is503
                ? 'O assistente está com alta demanda no momento. Tente novamente em alguns segundos.'
                : rawMsg || 'Erro interno no servidor.',
        });
    }
});
app.get('/api/agent/history', auth_middleware_1.authMiddleware, async (req, res) => {
    try {
        const userId = req.userId;
        const result = await db_1.pool.query(`SELECT role, content
       FROM agent_messages
       WHERE user_id = $1
       ORDER BY id ASC`, [userId]);
        const messages = result.rows.map((row) => ({
            role: row.role === 'user' ? 'user' : 'assistant',
            text: row.content,
        }));
        return res.json({ messages });
    }
    catch (err) {
        console.error('Erro ao buscar histórico:', err);
        return res.status(500).json({ error: 'Erro ao carregar histórico do chat.' });
    }
});
app.delete('/api/agent/history', auth_middleware_1.authMiddleware, async (req, res) => {
    try {
        const userId = req.userId;
        await (0, ecommerce_services_1.clearAgentHistory)(userId);
        return res.json({ success: true, message: 'Histórico limpo com sucesso.' });
    }
    catch (err) {
        console.error('Erro ao limpar histórico:', err);
        return res.status(500).json({ error: 'Erro ao limpar histórico do chat.' });
    }
});
const PORT = Number(process.env.PORT) || 3001;
app.listen(PORT, () => {
    console.log(`API rodando em http://localhost:${PORT}`);
});
//# sourceMappingURL=server.js.map