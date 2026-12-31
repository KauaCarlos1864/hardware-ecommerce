import { useEffect, useState, type FormEvent } from 'react';
import { SupportPage } from './pages/SupportPage';
import { FavoritesPage } from './pages/FavoritesPage';
import { ScrollToTop } from './components/ScrollToTop';
import { Link, Route, Routes, useNavigate } from 'react-router-dom';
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
import { ProfilePage } from './pages/ProfilePage';

const PRODUCTS_CACHE_KEY = 'hw_store_products_v1';
const FAVORITES_CACHE_KEY = 'hw_store_favorites_v1';

export default function App() {
  const navigate = useNavigate();
  const [headerSearch, setHeaderSearch] = useState('');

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

  // Estados globais (com cache local para produtos)
  const [products, setProducts] = useState<Product[]>(() => {
    try {
      const cached = localStorage.getItem(PRODUCTS_CACHE_KEY);
      return cached ? JSON.parse(cached) : [];
    } catch {
      return [];
    }
  });
  const [productsLoading, setProductsLoading] = useState(() => {
    try {
      const cached = localStorage.getItem(PRODUCTS_CACHE_KEY);
      const parsed = cached ? JSON.parse(cached) : [];
      return !Array.isArray(parsed) || parsed.length === 0;
    } catch {
      return true;
    }
  });

  const [favoriteIds, setFavoriteIds] = useState<number[]>(() => {
    try {
      const cached = localStorage.getItem(FAVORITES_CACHE_KEY);
      return cached ? JSON.parse(cached) : [];
    } catch {
      return [];
    }
  });

  function toggleFavorite(productId: number) {
    setFavoriteIds((prev) => {
      const next = prev.includes(productId)
        ? prev.filter((id) => id !== productId)
        : [...prev, productId];
      localStorage.setItem(FAVORITES_CACHE_KEY, JSON.stringify(next));
      return next;
    });
  }

  const [cart, setCart] = useState<{ items: CartItem[]; total: number }>({
    items: [],
    total: 0,
  });
  const [messages, setMessages] = useState<ChatMessage[]>([WELCOME_MESSAGE]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [isCartOpen, setIsCartOpen] = useState(false);

  function handleUpdateUser(updatedUser: AuthUser) {
    setUser(updatedUser);
    localStorage.setItem('user', JSON.stringify(updatedUser));
  }

  function handleHeaderSearch(e: FormEvent) {
    e.preventDefault();
    const q = headerSearch.trim();
    if (q) {
      navigate(`/produtos?busca=${encodeURIComponent(q)}`);
    } else {
      navigate('/produtos');
    }
  }

  async function fetchProducts() {
    try {
      const res = await fetch(`${API_URL}/api/products`);
      if (res.ok) {
        const data = await res.json();
        setProducts(data);
        localStorage.setItem(PRODUCTS_CACHE_KEY, JSON.stringify(data));
      }
    } catch (err) {
      console.error('Erro ao carregar produtos:', err);
    } finally {
      setProductsLoading(false);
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

  function openRegisterModal() {
    setAuthMode('register');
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
  const cartCount = cart.items.reduce((acc, item) => acc + item.quantity, 0);

  return (
    <div className="flex min-h-screen flex-col bg-surface text-slate-100">
      <ScrollToTop />
      {/* Header estilo E-commerce */}
      <header className="sticky top-0 z-30 border-b border-slate-800 bg-surface shadow-lg">
        {/* Linha principal */}
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-6 py-3.5">
          {/* Logo */}
          <Link
            to="/"
            className="flex shrink-0 items-center gap-2 text-xl font-extrabold tracking-tight text-white"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand text-lg text-white">
              ⚡
            </span>
            <span>
              Hardware<span className="text-brand-soft">Store</span>
            </span>
          </Link>

          {/* Barra de busca branca central */}
          <form
            onSubmit={handleHeaderSearch}
            className="order-3 flex w-full flex-1 overflow-hidden rounded-lg bg-white shadow-sm md:order-2 md:mx-4 md:max-w-2xl"
          >
            <input
              type="text"
              value={headerSearch}
              onChange={(e) => setHeaderSearch(e.target.value)}
              placeholder="Buscar produtos, placas de vídeo, processadores..."
              className="w-full px-4 py-2.5 text-sm text-slate-900 placeholder-slate-500 outline-none"
            />
            <button
              type="submit"
              aria-label="Buscar"
              className="flex items-center justify-center border-l border-slate-200 px-4 text-slate-600 hover:bg-slate-100 hover:text-brand"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-5 w-5"
              >
                <circle cx="11" cy="11" r="8" />
                <path d="m21 21-4.3-4.3" />
              </svg>
            </button>
          </form>

          {/* Ações à direita: Conta, Favoritos, Carrinho, Suporte */}
          <div className="order-2 flex items-center gap-3 md:order-3">
            {user ? (
              <div className="flex items-center gap-2.5 text-sm">
                <Link
                  to="/perfil"
                  title="Meu Perfil"
                  className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-full border border-slate-700 bg-slate-800 text-base hover:border-brand-soft"
                >
                  {user.avatarUrl ? (
                    <img
                      src={user.avatarUrl}
                      alt={user.name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    '👤'
                  )}
                </Link>
                <div className="hidden leading-tight sm:block">
                  <p className="text-xs text-slate-400">Olá,</p>
                  <div className="flex items-center gap-2">
                    <Link
                      to="/perfil"
                      className="font-semibold text-white hover:text-brand-light"
                    >
                      {user.name}
                    </Link>
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="text-xs text-rose-400 hover:underline"
                    >
                      Sair
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-2.5 text-left text-sm">
                <span className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-700 bg-slate-800 text-base">
                  👤
                </span>
                <div className="hidden leading-tight sm:block">
                  <p className="text-xs text-slate-400">Olá,</p>
                  <p className="font-semibold text-white">
                    <button
                      type="button"
                      onClick={openLoginModal}
                      className="underline transition hover:text-brand-light"
                    >
                      Entre
                    </button>{' '}
                    ou{' '}
                    <button
                      type="button"
                      onClick={openRegisterModal}
                      className="underline transition hover:text-brand-light"
                    >
                      Cadastre-se
                    </button>
                  </p>
                </div>
              </div>
            )}

            {/* Ícone de Favoritos */}
            <Link
              to="/favoritos"
              aria-label="Favoritos"
              title="Favoritos"
              className="relative flex h-10 w-10 items-center justify-center rounded-lg text-3xl leading-none text-slate-200 hover:bg-slate-800 hover:text-rose-400"
            >
              ♡
              {favoriteIds.length > 0 && (
                <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-500 px-1 text-[11px] font-bold text-white">
                  {favoriteIds.length}
                </span>
              )}
            </Link>

            {/* Botão do Carrinho com badge */}
            <button
              type="button"
              onClick={() => setIsCartOpen(true)}
              aria-label="Abrir carrinho"
              title="Carrinho"
              className="relative flex h-10 w-10 items-center justify-center rounded-lg text-xl text-slate-200 hover:bg-slate-800 hover:text-white"
            >
              🛒
              <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-orange-500 px-1 text-[11px] font-bold text-white">
                {cartCount}
              </span>
            </button>

            {/* Ícone de Assistência */}
            <Link
              to="/suporte"
              aria-label="Suporte"
              title="Suporte"
              className="flex h-10 w-10 items-center justify-center rounded-lg text-xl text-slate-200 hover:bg-slate-800 hover:text-brand-light"
            >
              🎧
            </Link>
          </div>
        </div>

        {/* Barra secundária de departamentos */}
        <div className="border-t border-slate-800/80 bg-slate-900/90">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-6 py-2">
            <nav className="flex flex-wrap items-center gap-2 text-xs font-medium">
              <Link
                to="/produtos"
                className="rounded-md border border-slate-700 bg-slate-800 px-3 py-1.5 font-semibold text-white hover:border-brand-hover hover:text-brand-light"
              >
                Departamentos
              </Link>
              <Link
                to="/"
                className="rounded-md px-3 py-1.5 text-slate-300 hover:bg-slate-800 hover:text-white"
              >
                Início
              </Link>
              <Link
                to="/produtos?departamento=hardware"
                className="rounded-md px-3 py-1.5 text-slate-300 hover:bg-slate-800 hover:text-brand-light"
              >
                Hardware
              </Link>
              <Link
                to="/produtos?departamento=armazenamento"
                className="rounded-md px-3 py-1.5 text-slate-300 hover:bg-slate-800 hover:text-brand-light"
              >
                Armazenamento
              </Link>
              <Link
                to="/produtos?departamento=perifericos"
                className="rounded-md px-3 py-1.5 text-slate-300 hover:bg-slate-800 hover:text-brand-light"
              >
                Periféricos
              </Link>
              <Link
                to="/produtos?departamento=outros"
                className="rounded-md px-3 py-1.5 text-slate-300 hover:bg-slate-800 hover:text-brand-light"
              >
                Outros
              </Link>
            </nav>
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
                isLoading={productsLoading}
                favoriteIds={favoriteIds}
                onToggleFavorite={toggleFavorite}
                onOpenChat={() => setIsChatOpen(true)}
              />
            }
          />
          <Route
            path="/produtos"
            element={
              <CatalogPage
                products={products}
                favoriteIds={favoriteIds}
                onToggleFavorite={toggleFavorite}
              />
            }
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
                token={token}
                cart={cart}
                onRequireAuth={openLoginModal}
                onUpdateQuantity={handleUpdateCartQuantity}
                onRemoveItem={handleRemoveFromCart}
                onOrderCreated={async () => {
                  if (token) await fetchCart(token);
                  await fetchProducts();
                }}
              />
            }
          />
          <Route
            path="/perfil"
            element={
              <ProfilePage
                token={token}
                user={user}
                onRequireAuth={openLoginModal}
                onLogout={handleLogout}
                onUpdateUser={handleUpdateUser}
              />
            }
          />
          <Route
            path="/suporte"
            element={<SupportPage onOpenChat={() => setIsChatOpen(true)} />}
          />
          <Route
            path="/favoritos"
            element={
              <FavoritesPage
                products={products}
                favoriteIds={favoriteIds}
                onToggleFavorite={toggleFavorite}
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
                Departamentos
              </h3>
              <ul className="mt-3 space-y-2 text-sm text-slate-400">
                <li>
                  <Link to="/produtos" className="transition hover:text-brand-light">
                    Todos os produtos
                  </Link>
                </li>
                <li>
                  <Link
                    to="/produtos?departamento=hardware"
                    className="transition hover:text-brand-light"
                  >
                    Hardware
                  </Link>
                </li>
                <li>
                  <Link
                    to="/produtos?departamento=armazenamento"
                    className="transition hover:text-brand-light"
                  >
                    Armazenamento
                  </Link>
                </li>
                <li>
                  <Link
                    to="/produtos?departamento=perifericos"
                    className="transition hover:text-brand-light"
                  >
                    Periféricos
                  </Link>
                </li>
                <li>
                  <Link
                    to="/produtos?departamento=outros"
                    className="transition hover:text-brand-light"
                  >
                    Outros
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="text-sm font-semibold uppercase tracking-wider text-white">
                Minha Conta
              </h3>
              <ul className="mt-3 space-y-2 text-sm text-slate-400">
                <li>
                  <Link to="/carrinho" className="transition hover:text-brand-light">
                    Seu carrinho
                  </Link>
                </li>
                <li>
                  <Link to="/favoritos" className="transition hover:text-brand-light">
                    Meus favoritos
                  </Link>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setIsChatOpen(true)}
                    className="transition hover:text-brand-light"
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
                      className="transition hover:text-brand-light"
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
            © 2026 Hardware Store + AI Agent · Projeto de portfólio desenvolvido por KauaCarlos1864.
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
                    className="text-brand-soft underline hover:text-brand-light"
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
                        <div className="flex items-center overflow-hidden rounded border border-slate-700 bg-surface">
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
                className="block w-full rounded-lg bg-brand py-2 text-center text-sm font-medium text-white hover:bg-brand-hover"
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
            <div className="flex items-center justify-between border-b border-slate-800 bg-surface/60 px-4 py-3">
              <div>
                <h2 className="text-sm font-semibold text-brand-light">Agente Personal Shopper</h2>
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
                  className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'
                    }`}
                >
                  <div
                    className={`max-w-[90%] rounded-xl px-3.5 py-2 text-sm whitespace-pre-wrap ${msg.role === 'user'
                      ? 'bg-brand text-white'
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
                className="flex-1 rounded-lg border border-slate-700 bg-surface px-3 py-2 text-sm text-white outline-none focus:border-brand-soft"
              />
              <button
                type="submit"
                disabled={loading}
                className="rounded-lg bg-brand px-3.5 py-2 text-sm font-medium text-white hover:bg-brand-hover disabled:opacity-50"
              >
                {user ? 'Enviar' : 'Entrar'}
              </button>
            </form>
          </div>
        )}

        <button
          type="button"
          onClick={() => setIsChatOpen((prev) => !prev)}
          className="flex items-center gap-2.5 rounded-full bg-brand px-7 py-4 text-base font-bold text-white transition hover:scale-105 hover:bg-brand-hover"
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
                    className="w-full rounded-lg border border-slate-700 bg-surface px-3 py-2 text-sm text-white outline-none focus:border-brand-soft"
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
                  className="w-full rounded-lg border border-slate-700 bg-surface px-3 py-2 text-sm text-white outline-none focus:border-brand-soft"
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
                  className="w-full rounded-lg border border-slate-700 bg-surface px-3 py-2 text-sm text-white outline-none focus:border-brand-soft"
                  placeholder="Mínimo 6 caracteres"
                />
              </div>

              <button
                type="submit"
                disabled={authLoading}
                className="w-full rounded-lg bg-brand py-2 text-sm font-medium text-white hover:bg-brand-hover disabled:opacity-50"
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
                className="text-brand-soft underline hover:text-brand-light"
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
