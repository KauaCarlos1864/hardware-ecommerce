import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { pool } from './db';
import { runEcommerceAgent } from './services/agent.service';
import {
  ecommerceServices,
  getAgentHistory,
  saveAgentMessage,
  clearAgentHistory,
} from './services/ecommerce.services';
import { authMiddleware, AuthRequest } from './middlewares/auth.middleware';

const app = express();
app.use(cors());
app.use(express.json());

const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret-change-me';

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

    const existing = await pool.query('SELECT id FROM users WHERE email = $1', [email]);
    if (existing.rows.length > 0) {
      return res.status(409).json({ error: 'Este e-mail já está cadastrado.' });
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const created = await pool.query(
      `INSERT INTO users (name, email, password_hash)
       VALUES ($1, $2, $3)
       RETURNING id, name, email, avatar_url AS "avatarUrl", bio`,
      [name, email, passwordHash]
    );

    const user = created.rows[0];
    const token = jwt.sign({ userId: user.id }, JWT_SECRET, { expiresIn: '7d' });

    return res.status(201).json({ token, user });
  } catch (err) {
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

    const result = await pool.query(
      `SELECT id, name, email, password_hash, avatar_url AS "avatarUrl", bio
       FROM users
       WHERE email = $1`,
      [email]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({ error: 'Credenciais inválidas.' });
    }

    const user = result.rows[0];
    const passwordMatch = await bcrypt.compare(password, user.password_hash);

    if (!passwordMatch) {
      return res.status(401).json({ error: 'Credenciais inválidas.' });
    }

    const token = jwt.sign({ userId: user.id }, JWT_SECRET, { expiresIn: '7d' });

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
  } catch (err) {
    console.error('Erro no login:', err);
    return res.status(500).json({ error: 'Erro interno ao fazer login.' });
  }
});

// --- Catálogo e Avaliações (Públicas) ---

app.get('/api/products', async (_req, res) => {
  try {
    const result = await pool.query(`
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
  } catch (err) {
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

    const result = await pool.query(
      `SELECT r.id, r.rating::float AS rating, r.comment, r.created_at AS "createdAt", u.name AS "userName"
       FROM product_reviews r
       JOIN users u ON u.id = r.user_id
       WHERE r.product_id = $1
       ORDER BY r.created_at DESC`,
      [productId]
    );
    return res.json(result.rows);
  } catch (err) {
    console.error('Erro ao buscar avaliações:', err);
    return res.status(500).json({ error: 'Erro interno ao carregar avaliações.' });
  }
});

// --- Rotas Protegidas (Exigem JWT) ---

app.get('/api/profile', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const userId = req.userId!;
    const result = await pool.query(
      `SELECT id, name, email, avatar_url AS "avatarUrl", bio
       FROM users
       WHERE id = $1`,
      [userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Usuário não encontrado.' });
    }

    return res.json(result.rows[0]);
  } catch (err) {
    console.error('Erro ao buscar perfil:', err);
    return res.status(500).json({ error: 'Erro interno ao carregar perfil.' });
  }
});

app.patch('/api/profile', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const userId = req.userId!;
    const { name, avatarUrl, bio } = req.body;

    if (!name || typeof name !== 'string' || name.trim().length < 2) {
      return res
        .status(400)
        .json({ error: 'Informe um nome válido (mínimo 2 caracteres).' });
    }

    const result = await pool.query(
      `UPDATE users
       SET name = $1,
           avatar_url = $2,
           bio = $3
       WHERE id = $4
       RETURNING id, name, email, avatar_url AS "avatarUrl", bio`,
      [
        name.trim(),
        typeof avatarUrl === 'string' && avatarUrl.trim() ? avatarUrl.trim() : null,
        typeof bio === 'string' && bio.trim() ? bio.trim() : null,
        userId,
      ]
    );

    return res.json(result.rows[0]);
  } catch (err) {
    console.error('Erro ao atualizar perfil:', err);
    return res.status(500).json({ error: 'Erro interno ao atualizar perfil.' });
  }
});

app.post('/api/products/:id/reviews', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const productId = Number(req.params.id);
    const userId = req.userId!;
    const { rating, comment } = req.body;

    if (!Number.isInteger(productId) || productId <= 0) {
      return res.status(400).json({ error: 'ID de produto inválido.' });
    }

    const numericRating = Number(rating);
    if (
      !Number.isFinite(numericRating) ||
      numericRating < 0.5 ||
      numericRating > 5 ||
      Math.round(numericRating * 10) % 5 !== 0
    ) {
      return res
        .status(400)
        .json({ error: 'A nota deve ser entre 0.5 e 5.0 (em passos de 0.5).' });
    }

    await pool.query(
      `INSERT INTO product_reviews (product_id, user_id, rating, comment)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (product_id, user_id)
       DO UPDATE SET rating = EXCLUDED.rating, comment = EXCLUDED.comment, created_at = CURRENT_TIMESTAMP`,
      [
        productId,
        userId,
        numericRating,
        typeof comment === 'string' && comment.trim() ? comment.trim() : null,
      ]
    );

    return res.status(201).json({ success: true });
  } catch (err) {
    console.error('Erro ao salvar avaliação:', err);
    return res.status(500).json({ error: 'Erro interno ao salvar avaliação.' });
  }
});

app.get('/api/cart', authMiddleware, async (req: AuthRequest, res) => {
  const userId = req.userId!;
  const result = await pool.query(
    `SELECT p.id AS "productId", p.name, p.price::float AS price, ci.quantity, (p.price * ci.quantity)::float AS subtotal
     FROM carts c
     JOIN cart_items ci ON ci.cart_id = c.id
     JOIN products p ON p.id = ci.product_id
     WHERE c.user_id = $1`,
    [userId]
  );
  const total = result.rows.reduce((acc, item) => acc + item.subtotal, 0);
  res.json({ items: result.rows, total });
});

app.post('/api/cart/items', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const userId = req.userId!;
    const productId = Number(req.body.productId);
    const quantity = Number(req.body.quantity ?? 1);

    if (!Number.isInteger(productId) || productId <= 0) {
      return res.status(400).json({ error: 'ID de produto inválido.' });
    }
    if (!Number.isInteger(quantity) || quantity <= 0) {
      return res.status(400).json({ error: 'Quantidade deve ser um inteiro positivo.' });
    }

    const cartRes = await pool.query(
      `INSERT INTO carts (user_id)
       VALUES ($1)
       ON CONFLICT (user_id) DO UPDATE SET user_id = EXCLUDED.user_id
       RETURNING id`,
      [userId]
    );
    const cartId = cartRes.rows[0].id;

    const prodRes = await pool.query(
      'SELECT stock_qty FROM products WHERE id = $1',
      [productId]
    );
    if (prodRes.rows.length === 0) {
      return res.status(404).json({ error: 'Produto não encontrado.' });
    }
    const stockQty = prodRes.rows[0].stock_qty;

    const existingRes = await pool.query(
      'SELECT quantity FROM cart_items WHERE cart_id = $1 AND product_id = $2',
      [cartId, productId]
    );
    const currentQty = existingRes.rows[0]?.quantity ?? 0;
    const newQty = Math.min(currentQty + quantity, stockQty);

    if (newQty <= 0) {
      return res.status(400).json({ error: 'Produto sem estoque disponível.' });
    }

    await pool.query(
      `INSERT INTO cart_items (cart_id, product_id, quantity)
       VALUES ($1, $2, $3)
       ON CONFLICT (cart_id, product_id)
       DO UPDATE SET quantity = $3`,
      [cartId, productId, newQty]
    );

    return res.status(201).json({ success: true, quantity: newQty });
  } catch (err) {
    console.error('Erro ao adicionar ao carrinho:', err);
    return res.status(500).json({ error: 'Erro interno ao adicionar item ao carrinho.' });
  }
});

app.patch('/api/cart/items/:productId', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const userId = req.userId!;
    const productId = Number(req.params.productId);
    const quantity = Number(req.body.quantity);

    if (!Number.isInteger(productId) || productId <= 0) {
      return res.status(400).json({ error: 'ID de produto inválido.' });
    }
    if (!Number.isInteger(quantity)) {
      return res.status(400).json({ error: 'Quantidade inválida.' });
    }

    const cartRes = await pool.query('SELECT id FROM carts WHERE user_id = $1', [userId]);
    if (cartRes.rows.length === 0) {
      return res.status(404).json({ error: 'Carrinho não encontrado.' });
    }
    const cartId = cartRes.rows[0].id;

    if (quantity <= 0) {
      await pool.query(
        'DELETE FROM cart_items WHERE cart_id = $1 AND product_id = $2',
        [cartId, productId]
      );
      return res.json({ success: true, removed: true });
    }

    const prodRes = await pool.query(
      'SELECT stock_qty FROM products WHERE id = $1',
      [productId]
    );
    if (prodRes.rows.length === 0) {
      return res.status(404).json({ error: 'Produto não encontrado.' });
    }
    const finalQty = Math.min(quantity, prodRes.rows[0].stock_qty);

    await pool.query(
      `UPDATE cart_items
       SET quantity = $3
       WHERE cart_id = $1 AND product_id = $2`,
      [cartId, productId, finalQty]
    );

    return res.json({ success: true, quantity: finalQty });
  } catch (err) {
    console.error('Erro ao atualizar quantidade:', err);
    return res.status(500).json({ error: 'Erro interno ao atualizar carrinho.' });
  }
});

app.delete('/api/cart/items/:productId', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const userId = req.userId!;
    const productId = Number(req.params.productId);

    if (!Number.isInteger(productId) || productId <= 0) {
      return res.status(400).json({ error: 'ID de produto inválido.' });
    }

    const cartRes = await pool.query('SELECT id FROM carts WHERE user_id = $1', [userId]);
    if (cartRes.rows.length === 0) {
      return res.json({ success: true });
    }
    const cartId = cartRes.rows[0].id;

    await pool.query(
      'DELETE FROM cart_items WHERE cart_id = $1 AND product_id = $2',
      [cartId, productId]
    );

    return res.json({ success: true });
  } catch (err) {
    console.error('Erro ao remover item:', err);
    return res.status(500).json({ error: 'Erro interno ao remover item do carrinho.' });
  }
});

app.post('/api/agent/chat', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const userId = req.userId!;
    const { message } = req.body;
    if (!message || typeof message !== 'string') {
      return res.status(400).json({ error: 'Envie o campo "message" como string.' });
    }

    const history = await getAgentHistory(userId, 10);

    const result = await runEcommerceAgent({
      userId,
      userMessage: message,
      history,
      services: ecommerceServices,
    });

    await saveAgentMessage(userId, 'user', message);
    await saveAgentMessage(userId, 'model', result.reply);

    return res.json(result);
  } catch (err) {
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

app.get('/api/agent/history', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const userId = req.userId!;
    const result = await pool.query(
      `SELECT role, content
       FROM agent_messages
       WHERE user_id = $1
       ORDER BY id ASC`,
      [userId]
    );

    const messages = result.rows.map((row) => ({
      role: row.role === 'user' ? 'user' : 'assistant',
      text: row.content,
    }));

    return res.json({ messages });
  } catch (err) {
    console.error('Erro ao buscar histórico:', err);
    return res.status(500).json({ error: 'Erro ao carregar histórico do chat.' });
  }
});

app.delete('/api/agent/history', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const userId = req.userId!;
    await clearAgentHistory(userId);
    return res.json({ success: true, message: 'Histórico limpo com sucesso.' });
  } catch (err) {
    console.error('Erro ao limpar histórico:', err);
    return res.status(500).json({ error: 'Erro ao limpar histórico do chat.' });
  }
});

const PORT = Number(process.env.PORT) || 3001;
app.listen(PORT, () => {
  console.log(`API rodando em http://localhost:${PORT}`);
});
