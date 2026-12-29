import { useEffect, useState, type FormEvent } from 'react';
import { Link, Route, Routes } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import {
  API_URL,
  WELCOME_MESSAGE,
  type AuthUser,
  type CartItem,
  type ChatMessage,
  type Product,
} from './types';
import { HomePage } from './pages/HomePage';
import { CatalogPage } from './pages/CatalogPage';
import { ProductDetailPage } from './pages/ProductDetailPage';
import { CartPage } from './pages/CartPage';

export default function App() {
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('token'));
  const [user, setUser] = useState<AuthUser | null>(() => {
    const saved = localStorage.getItem('user');
    return saved ? JSON.parse(saved) : null;
  });

  // Estado do modal de autenticação
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [authName, setAuthName] = useState('');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  // Estados globais
  const [products, setProducts] = useState<Product[]>([]);
  const [cart, setCart] = useState<{ items: CartItem[]; total: number }>({
    items: [],
    total: 0,
  });
  const [messages, setMessages] = useState<ChatMessage[]>([WELCOME_MESSAGE]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [isCartOpen, setIsCartOpen] = useState(false);

  async function fetchProducts() {
    const res = await fetch(`${API_URL}/api/products`);
    if (res.ok) {
      const data = await res.json();
      setProducts(data);
    }
  }

  async function fetchCart(currentToken: string) {
    const res = await fetch(`${API_URL}/api/cart`, {
      headers: { Authorization: `Bearer ${currentToken}` },
    });

    if (res.status === 401) {
      handleLogout();
      return;
    }

    if (res.ok) {
      const data = await res.json();
      setCart(data);
    }
  }

  async function handleAddToCart(productId: number, quantity = 1) {
    if (!token) {
      openLoginModal();
      return;
    }

    const res = await fetch(`${API_URL}/api/cart/items`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ productId, quantity }),
    });

    if (res.status === 401) {
      handleLogout();
      openLoginModal();
      return;
    }

    if (res.ok) {
      await fetchCart(token);
      setIsCartOpen(true);
    }
  }

  async function handleUpdateCartQuantity(productId: number, quantity: number) {
    if (!token) return;

    const res = await fetch(`${API_URL}/api/cart/items/${productId}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ quantity }),
    });

    if (res.status === 401) {
      handleLogout();
      openLoginModal();
      return;
    }

    if (res.ok) {
      await fetchCart(token);
    }
  }

  async function handleRemoveFromCart(productId: number) {
    if (!token) return;

    const res = await fetch(`${API_URL}/api/cart/items/${productId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });

    if (res.status === 401) {
      handleLogout();
      openLoginModal();
      return;
    }

    if (res.ok) {
      await fetchCart(token);
    }
  }

  async function fetchHistory(currentToken: string) {
    const res = await fetch(`${API_URL}/api/agent/history`, {
      headers: { Authorization: `Bearer ${currentToken}` },
    });

    if (res.status === 401) {
      handleLogout();
      return;
    }

    if (res.ok) {
      const data = await res.json();
      if (data.messages && data.messages.length > 0) {
        setMessages(data.messages);
      } else {
        setMessages([WELCOME_MESSAGE]);
      }
    }
  }

  async function handleClearHistory() {
    if (!token) return;

    const res = await fetch(`${API_URL}/api/agent/history`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });

    if (res.status === 401) {
      handleLogout();
      return;
    }

    if (res.ok) {
      setMessages([WELCOME_MESSAGE]);
    }
  }

  useEffect(() => {
    fetchProducts();
  }, []);

  useEffect(() => {
    if (token) {
      fetchCart(token);
      fetchHistory(token);
    } else {
      setCart({ items: [], total: 0 });
    }
  }, [token]);

  function handleLogout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setToken(null);
    setUser(null);
    setCart({ items: [], total: 0 });
    setMessages([
      {
        role: 'assistant',
        text: 'Você saiu da sua conta. Faça login para continuar usando o Personal Shopper e seu carrinho.',
      },
    ]);
  }

  function openLoginModal() {
    setAuthMode('login');
    setAuthError('');
    setShowAuthModal(true);
  }

  async function handleAuthSubmit(e: FormEvent) {
    e.preventDefault();
    setAuthError('');
    setAuthLoading(true);

    try {
      const endpoint = authMode === 'login' ? '/api/auth/login' : '/api/auth/register';
      const body =
        authMode === 'login'
          ? { email: authEmail, password: authPassword }
          : { name: authName, email: authEmail, password: authPassword };

      const res = await fetch(`${API_URL}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Falha na autenticação.');
      }

      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));
      setToken(data.token);
      setUser(data.user);
      setShowAuthModal(false);
      setAuthName('');
      setAuthEmail('');
      setAuthPassword('');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Erro ao conectar na API.');
    } finally {
      setAuthLoading(false);
    }
  }

  async function handleSendMessage(e: FormEvent) {
    e.preventDefault();
    const text = input.trim();
    if (!text || loading) return;

    if (!token) {
      openLoginModal();
      return;
    }

    setInput('');
    setMessages((prev) => [...prev, { role: 'user', text }]);
    setLoading(true);

    try {
      const res = await fetch(`${API_URL}/api/agent/chat`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ message: text }),
      });

      if (res.status === 401) {
        handleLogout();
        openLoginModal();
        throw new Error('Sua sessão expirou. Faça login novamente.');
      }

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Erro ao conversar com o agente.');
      }

      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: data.reply,
          actions: data.executedActions,
        },
      ]);

      if (data.cartUpdated) {
        await fetchCart(token);
      }
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: err instanceof Error ? err.message : 'Erro de conexão com a API.',
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  const categories = ['todos', ...Array.from(new Set(products.map((p) => p.category)))];

  return (
    <div className="flex min-h-screen flex-col bg-slate-950 text-slate-100">
      {/* Header / Navbar */}
      <header className="border-b border-slate-800 bg-slate-900/80 px-6 py-4 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-6">
            <Link to="/" className="text-xl font-bold tracking-tight text-cyan-400">
              Hardware Store + AI Agent
            </Link>

            <nav className="flex items-center gap-4 text-sm font-medium text-slate-300">
              <Link to="/" className="transition hover:text-cyan-400">
                Início
              </Link>
              <Link to="/produtos" className="transition hover:text-cyan-400">
                Catálogo
              </Link>
              <Link to="/carrinho" className="transition hover:text-cyan-400">
                Carrinho
              </Link>
            </nav>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setIsCartOpen(true)}
              className="rounded-full bg-slate-800 px-4 py-1.5 text-sm font-medium transition hover:bg-slate-700"
            >
              Carrinho: {cart.items.reduce((acc, item) => acc + item.quantity, 0)} itens ·{' '}
              <span className="text-emerald-400">
                R$ {cart.total.toFixed(2).replace('.', ',')}
              </span>
            </button>

            {user ? (
              <div className="flex items-center gap-3 rounded-full border border-slate-700 bg-slate-800/80 px-4 py-1.5 text-sm">
                <span className="text-slate-200">Olá, {user.name}</span>
                <button
                  onClick={handleLogout}
                  className="text-xs font-medium text-rose-400 hover:text-rose-300"
                >
                  Sair
                </button>
              </div>
            ) : (
              <button
                onClick={openLoginModal}
                className="rounded-full bg-cyan-600 px-4 py-1.5 text-sm font-medium text-white hover:bg-cyan-500"
              >
                Entrar / Cadastrar
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Conteúdo das rotas */}
      <div className="flex-1">
        <Routes>
          <Route
            path="/"
            element={
              <HomePage
                products={products}
                categories={categories}
                onOpenChat={() => setIsChatOpen(true)}
              />
            }
          />
          <Route
            path="/produtos"
            element={<CatalogPage products={products} categories={categories} />}
          />
          <Route
            path="/produto/:id"
            element={
              <ProductDetailPage
                products={products}
                token={token}
                user={user}
                onRequireAuth={openLoginModal}
                onLogout={handleLogout}
                onRefreshProducts={fetchProducts}
                onAddToCart={handleAddToCart}
              />
            }
          />
          <Route
            path="/carrinho"
            element={
              <CartPage
                user={user}
                cart={cart}
                onRequireAuth={openLoginModal}
                onUpdateQuantity={handleUpdateCartQuantity}
                onRemoveItem={handleRemoveFromCart}
              />
            }
          />
        </Routes>
      </div>

      {/* Footer */}
      <footer className="mt-12 border-t border-slate-800 bg-slate-900/60">
        <div className="mx-auto max-w-7xl px-6 py-10">
          <div className="grid grid-cols-1 gap-8 sm:grid-cols-3">
            <div>
              <h3 className="text-sm font-semibold uppercase tracking-wider text-white">
                Categorias
              </h3>
              <ul className="mt-3 space-y-2 text-sm text-slate-400">
                {categories.map((cat) => (
                  <li key={cat}>
                    <Link
                      to={
                        cat === 'todos'
                          ? '/produtos'
                          : `/produtos?categoria=${encodeURIComponent(cat)}`
                      }
                      className="capitalize transition hover:text-cyan-400"
                    >
                      {cat === 'todos' ? 'Todos os produtos' : cat.replace(/-/g, ' ')}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="text-sm font-semibold uppercase tracking-wider text-white">
                Minha Conta
              </h3>
              <ul className="mt-3 space-y-2 text-sm text-slate-400">
                <li>
                  <Link to="/carrinho" className="transition hover:text-cyan-400">
                    Seu carrinho
                  </Link>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setIsChatOpen(true)}
                    className="transition hover:text-cyan-400"
                  >
                    Assistente Personal Shopper
                  </button>
                </li>
                <li>
                  {user ? (
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="transition hover:text-rose-400"
                    >
                      Sair da conta ({user.name})
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={openLoginModal}
                      className="transition hover:text-cyan-400"
                    >
                      Entrar / Cadastrar
                    </button>
                  )}
                </li>
              </ul>
            </div>

            <div>
              <h3 className="text-sm font-semibold uppercase tracking-wider text-white">
                Sobre o Projeto
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-slate-400">
                E-commerce demonstrativo de hardware construído com React, TypeScript,
                Node.js, Express, PostgreSQL e integração com Gemini AI (@google/genai)
                com memória persistente e checagem de compatibilidade.
              </p>
            </div>
          </div>

          <div className="mt-8 border-t border-slate-800 pt-6 text-center text-xs text-slate-500">
            © 2026 Hardware Store + AI Agent · Projeto de portfólio desenvolvido por Kauã.
          </div>
        </div>
      </footer>

      {/* Drawer lateral do Carrinho */}
      {isCartOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-sm">
          <div className="flex h-full w-full max-w-sm flex-col border-l border-slate-800 bg-slate-900 p-5 shadow-2xl">
            <div className="mb-4 flex items-center justify-between border-b border-slate-800 pb-3">
              <h2 className="text-lg font-semibold text-white">Seu Carrinho</h2>
              <button
                type="button"
                onClick={() => setIsCartOpen(false)}
                className="text-slate-400 hover:text-white"
              >
                ✕
              </button>
            </div>

            <div className="flex-1 overflow-y-auto">
              {!user ? (
                <p className="text-sm text-slate-400">
                  <button
                    onClick={() => {
                      setIsCartOpen(false);
                      openLoginModal();
                    }}
                    className="text-cyan-400 underline hover:text-cyan-300"
                  >
                    Faça login
                  </button>{' '}
                  para ver e gerenciar seu carrinho.
                </p>
              ) : cart.items.length === 0 ? (
                <p className="text-sm text-slate-500">Carrinho vazio.</p>
              ) : (
                <ul className="space-y-3">
                  {cart.items.map((item) => (
                    <li
                      key={item.productId}
                      className="rounded-lg bg-slate-800/60 p-3 text-sm"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="font-medium text-white">{item.name}</p>
                        <span className="shrink-0 font-semibold text-emerald-400">
                          R$ {item.subtotal.toFixed(2).replace('.', ',')}
                        </span>
                      </div>

                      <div className="mt-2 flex items-center justify-between">
                        <div className="flex items-center overflow-hidden rounded border border-slate-700 bg-slate-950">
                          <button
                            type="button"
                            onClick={() =>
                              handleUpdateCartQuantity(item.productId, item.quantity - 1)
                            }
                            className="px-2 py-0.5 text-xs text-slate-300 hover:bg-slate-800"
                          >
                            -
                          </button>
                          <span className="px-2.5 text-xs font-medium text-white">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              handleUpdateCartQuantity(item.productId, item.quantity + 1)
                            }
                            className="px-2 py-0.5 text-xs text-slate-300 hover:bg-slate-800"
                          >
                            +
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleRemoveFromCart(item.productId)}
                          className="text-xs font-medium text-rose-400 hover:text-rose-300"
                        >
                          Remover
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="mt-4 space-y-3 border-t border-slate-800 pt-3">
              <div className="flex items-center justify-between font-bold">
                <span>Total</span>
                <span className="text-emerald-400">
                  R$ {cart.total.toFixed(2).replace('.', ',')}
                </span>
              </div>
              <Link
                to="/carrinho"
                onClick={() => setIsCartOpen(false)}
                className="block w-full rounded-lg bg-cyan-600 py-2 text-center text-sm font-medium text-white hover:bg-cyan-500"
              >
                Ver página do carrinho
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Widget flutuante do Agente Personal Shopper */}
      <div
        onMouseEnter={() => setIsChatOpen(true)}
        onMouseLeave={() => setIsChatOpen(false)}
        className="fixed bottom-6 right-6 z-40 flex flex-col items-end gap-3"
      >
        {isChatOpen && (
          <div className="flex h-120 w-90 max-w-[92vw] flex-col overflow-hidden rounded-2xl border border-slate-700 bg-slate-900 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 bg-slate-950/60 px-4 py-3">
              <div>
                <h2 className="text-sm font-semibold text-cyan-400">Agente Personal Shopper</h2>
                <p className="text-[11px] text-slate-400">
                  {user
                    ? 'Online · Consulta estoque e compatibilidade'
                    : 'Faça login para conversar'}
                </p>
              </div>
              <div className="flex items-center gap-2">
                {user && messages.length > 1 && (
                  <button
                    type="button"
                    onClick={handleClearHistory}
                    className="rounded-lg border border-slate-700 px-2 py-1 text-[11px] text-slate-300 hover:border-rose-500/50 hover:text-rose-300"
                  >
                    Limpar
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setIsChatOpen(false)}
                  className="text-slate-400 hover:text-white"
                >
                  ✕
                </button>
              </div>
            </div>

            <div className="flex-1 space-y-3 overflow-y-auto p-4">
              {messages.map((msg, idx) => (
                <div
                  key={idx}
                  className={`flex flex-col ${
                    msg.role === 'user' ? 'items-end' : 'items-start'
                  }`}
                >
                  <div
                    className={`max-w-[90%] rounded-xl px-3.5 py-2 text-sm whitespace-pre-wrap ${
                      msg.role === 'user'
                        ? 'bg-cyan-600 text-white'
                        : 'bg-slate-800 text-slate-100'
                    }`}
                  >
                    {msg.role === 'assistant' ? (
                      <ReactMarkdown
                        components={{
                          strong: ({ children }) => (
                            <strong className="font-semibold text-white">{children}</strong>
                          ),
                          ul: ({ children }) => (
                            <ul className="my-1 list-disc space-y-1 pl-4">{children}</ul>
                          ),
                          ol: ({ children }) => (
                            <ol className="my-1 list-decimal space-y-1 pl-4">{children}</ol>
                          ),
                          p: ({ children }) => <p className="mb-1 last:mb-0">{children}</p>,
                        }}
                      >
                        {msg.text}
                      </ReactMarkdown>
                    ) : (
                      msg.text
                    )}
                  </div>
                  {msg.actions && msg.actions.length > 0 && (
                    <span className="mt-1 text-[11px] text-slate-400">
                      Ações: {msg.actions.join(' → ')}
                    </span>
                  )}
                </div>
              ))}
              {loading && (
                <div className="text-xs text-slate-400">
                  Agente pensando e consultando o banco...
                </div>
              )}
            </div>

            <form
              onSubmit={handleSendMessage}
              className="flex gap-2 border-t border-slate-800 p-3"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={user ? 'Ex: Quero uma GPU até R$ 2100...' : 'Entre para enviar...'}
                className="flex-1 rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white outline-none focus:border-cyan-500"
              />
              <button
                type="submit"
                disabled={loading}
                className="rounded-lg bg-cyan-600 px-3.5 py-2 text-sm font-medium text-white hover:bg-cyan-500 disabled:opacity-50"
              >
                {user ? 'Enviar' : 'Entrar'}
              </button>
            </form>
          </div>
        )}

        <button
          type="button"
          onClick={() => setIsChatOpen((prev) => !prev)}
          className="flex items-center gap-2.5 rounded-full bg-cyan-600 px-7 py-4 text-base font-bold text-white shadow-xl shadow-cyan-950/60 transition hover:scale-105 hover:bg-cyan-500"
        >
          <span className="text-xl">💬</span>
          <span>{isChatOpen ? 'Fechar Assistente' : 'Assistente IA'}</span>
        </button>
      </div>

      {/* Modal de Login / Cadastro */}
      {showAuthModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-bold text-white">
                {authMode === 'login' ? 'Entrar na sua conta' : 'Criar nova conta'}
              </h2>
              <button
                onClick={() => setShowAuthModal(false)}
                className="text-slate-400 hover:text-white"
              >
                ✕
              </button>
            </div>

            {authError && (
              <div className="mb-4 rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-sm text-rose-300">
                {authError}
              </div>
            )}

            <form onSubmit={handleAuthSubmit} className="space-y-4">
              {authMode === 'register' && (
                <div>
                  <label className="mb-1 block text-xs text-slate-400">Nome</label>
                  <input
                    type="text"
                    required
                    value={authName}
                    onChange={(e) => setAuthName(e.target.value)}
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white outline-none focus:border-cyan-500"
                    placeholder="Seu nome"
                  />
                </div>
              )}

              <div>
                <label className="mb-1 block text-xs text-slate-400">E-mail</label>
                <input
                  type="email"
                  required
                  value={authEmail}
                  onChange={(e) => setAuthEmail(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white outline-none focus:border-cyan-500"
                  placeholder="voce@exemplo.com"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs text-slate-400">Senha</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={authPassword}
                  onChange={(e) => setAuthPassword(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white outline-none focus:border-cyan-500"
                  placeholder="Mínimo 6 caracteres"
                />
              </div>

              <button
                type="submit"
                disabled={authLoading}
                className="w-full rounded-lg bg-cyan-600 py-2 text-sm font-medium text-white hover:bg-cyan-500 disabled:opacity-50"
              >
                {authLoading
                  ? 'Aguarde...'
                  : authMode === 'login'
                    ? 'Entrar'
                    : 'Cadastrar'}
              </button>
            </form>

            <p className="mt-4 text-center text-xs text-slate-400">
              {authMode === 'login' ? 'Não tem uma conta?' : 'Já tem uma conta?'}{' '}
              <button
                type="button"
                onClick={() => {
                  setAuthMode(authMode === 'login' ? 'register' : 'login');
                  setAuthError('');
                }}
                className="text-cyan-400 underline hover:text-cyan-300"
              >
                {authMode === 'login' ? 'Cadastre-se' : 'Faça login'}
              </button>
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
