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

const ICON_PATHS = {
  search: 'M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16Zm10 2-4.3-4.3',
  user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-8 9a8 8 0 0 1 16 0',
  heart: 'M12 20s-8-4.6-8-10.7A4.6 4.6 0 0 1 12 6.4a4.6 4.6 0 0 1 8 2.9C20 15.4 12 20 12 20Z',
  cart: 'M3 4h2l2.4 11h10.2L20 7H6M9 20h.01M17 20h.01',
  headset: 'M4 14v-2a8 8 0 0 1 16 0v2M4 14h3v5H5a1 1 0 0 1-1-1v-4Zm16 0h-3v5h2a1 1 0 0 0 1-1v-4Z',
  chat: 'M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12Z',
  grid: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z',
  close: 'M6 6l12 12M18 6 6 18',
};

function Icon({ name }: { name: keyof typeof ICON_PATHS }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-5 w-5 shrink-0"
      aria-hidden="true"
    >
      <path d={ICON_PATHS[name]} />
    </svg>
  );
}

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
    <div className="flex min-h-screen flex-col bg-surface">
      <ScrollToTop />
      {/* Header estilo E-commerce */}
      <header className="sticky top-0 z-30 border-b border-surface-border bg-surface/95 shadow-lg shadow-brand-dark/20 backdrop-blur">
        {/* Linha principal */}
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-4 gap-y-3 px-4 py-3 sm:px-6 sm:py-4">
          <Link
            to="/"
            className="flex shrink-0 items-center gap-2.5 rounded-full text-xl font-black tracking-tight text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-soft"
          >
            <img
              src="/lunaicon.png"
              alt="HardwareStore"
              className="h-11 w-11 rounded-full object-cover ring-2 ring-brand sm:h-12 sm:w-12"
            />
            <span>
              Hardware<span className="text-brand-soft">Store</span>
            </span>
          </Link>


          {/* Barra de busca branca central */}
          <form
            onSubmit={handleHeaderSearch}
            className="order-3 flex w-full flex-1 items-center gap-1 rounded-full border border-surface-border bg-surface-card p-1 transition focus-within:border-brand-soft focus-within:ring-4 focus-within:ring-brand/40 md:order-2 md:mx-4 md:w-auto md:max-w-2xl"
          >
            <input
              type="text"
              value={headerSearch}
              onChange={(e) => setHeaderSearch(e.target.value)}
              placeholder="Buscar produtos, placas de vídeo, processadores..."
              className="min-w-0 flex-1 bg-transparent px-4 py-2 text-sm text-white placeholder:text-brand-light/55 outline-none"
            />
            <button
              type="submit"
              aria-label="Buscar"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand text-white transition-colors hover:bg-brand-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-soft"
            >
              <Icon name="search" />
            </button>
          </form>

          {/* Ações à direita: Conta, Favoritos, Carrinho, Suporte */}
          <div className="order-2 flex items-center gap-1 sm:gap-2 md:order-3">
            {user ? (
              <div className="mr-1 flex items-center gap-2.5 text-sm">
                <Link
                  to="/perfil"
                  title="Meu Perfil"
                  className="flex h-11 w-11 items-center justify-center overflow-hidden rounded-full border border-surface-border bg-surface-elevated text-brand-light transition-colors hover:border-brand-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-soft"
                >
                  {user.avatarUrl ? (
                    <img
                      src={user.avatarUrl}
                      alt={user.name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <Icon name="user" />
                  )}
                </Link>
                <div className="hidden leading-tight sm:block">
                  <p className="text-xs text-brand-light/65">Olá,</p>
                  <div className="flex items-center gap-2">
                    <Link
                      to="/perfil"
                      className="rounded font-medium text-white transition-colors hover:text-brand-light focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-soft"
                    >
                      {user.name}
                    </Link>
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="rounded text-xs text-rose-300 underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-soft"
                    >
                      Sair
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="mr-1 flex items-center gap-2.5 text-left text-sm">
                <span className="hidden h-11 w-11 items-center sm:flex justify-center overflow-hidden rounded-full border border-surface-border bg-surface-elevated text-brand-light">
                  <Icon name="user" />
                </span>
                <div className="leading-tight">
                  <p className="hidden text-xs text-brand-light/65 sm:block">Olá,</p>
                  <p className="text-xs text-brand-light/70 sm:text-sm">
                    <button
                      type="button"
                      onClick={openLoginModal}
                      className="rounded font-medium text-white underline decoration-brand-soft/60 underline-offset-4 transition-colors hover:text-brand-light focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-soft"
                    >
                      Entre
                    </button>{' '}
                    ou{' '}
                    <button
                      type="button"
                      onClick={openRegisterModal}
                      className="rounded font-medium text-white underline decoration-brand-soft/60 underline-offset-4 transition-colors hover:text-brand-light focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-soft"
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
              className="relative flex h-11 w-11 items-center justify-center rounded-full text-brand-light transition-colors hover:bg-surface-elevated hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-soft"
            >
              <Icon name="heart" />
              {favoriteIds.length > 0 && (
                <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full px-1 text-[11px] font-bold text-surface ring-2 ring-surface bg-brand-soft">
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
              className="relative flex h-11 w-11 items-center justify-center rounded-full text-brand-light transition-colors hover:bg-surface-elevated hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-soft"
            >
              <Icon name="cart" />
              <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full px-1 text-[11px] font-bold text-surface ring-2 ring-surface bg-accent">
                {cartCount}
              </span>
            </button>

            {/* Ícone de Assistência */}
            <Link
              to="/suporte"
              aria-label="Suporte"
              title="Suporte"
              className="relative flex h-11 w-11 items-center justify-center rounded-full text-brand-light transition-colors hover:bg-surface-elevated hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-soft"
            >
              <Icon name="headset" />
            </Link>
          </div>
        </div>

        {/* Barra secundária de departamentos */}
        <div className="border-t border-surface-border/60">
          <div className="mx-auto max-w-7xl px-4 py-2 sm:px-6">
            <nav className="flex items-center gap-3 overflow-x-auto p-1.5 text-sm font-medium">
              <Link
                to="/produtos"
                className="flex shrink-0 items-center gap-2 rounded-full bg-brand px-4 py-2 font-bold text-white transition-colors hover:bg-brand-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-soft"
              >
                <Icon name="grid" />
                Departamentos
              </Link>
              <Link
                to="/"
                className="shrink-0 rounded-full px-4 py-2 text-brand-light/80 transition-colors hover:bg-surface-elevated hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-soft"
              >
                Início
              </Link>
              <Link
                to="/produtos?departamento=hardware"
                className="shrink-0 rounded-full px-4 py-2 text-brand-light/80 transition-colors hover:bg-surface-elevated hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-soft"
              >
                Hardware
              </Link>
              <Link
                to="/produtos?departamento=armazenamento"
                className="shrink-0 rounded-full px-4 py-2 text-brand-light/80 transition-colors hover:bg-surface-elevated hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-soft"
              >
                Armazenamento
              </Link>
              <Link
                to="/produtos?departamento=perifericos"
                className="shrink-0 rounded-full px-4 py-2 text-brand-light/80 transition-colors hover:bg-surface-elevated hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-soft"
              >
                Periféricos
              </Link>
              <Link
                to="/produtos?departamento=outros"
                className="shrink-0 rounded-full px-4 py-2 text-brand-light/80 transition-colors hover:bg-surface-elevated hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-soft"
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
      <footer className="mt-20 border-t border-surface-border bg-surface-card">
        <div className="mx-auto max-w-7xl px-6 pt-14 pb-28">
          <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1.6fr]">
            <div>
              <h3 className="text-base font-bold text-white">
                Departamentos
              </h3>
              <ul className="mt-4 space-y-3 text-sm text-brand-light/70">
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
              <h3 className="text-base font-bold text-white">
                Minha Conta
              </h3>
              <ul className="mt-4 space-y-3 text-sm text-brand-light/70">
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
                      className="rounded transition-colors hover:text-rose-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-soft"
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
              <h3 className="text-base font-bold text-white">
                Sobre o Projeto
              </h3>
              <p className="mt-4 max-w-md text-sm leading-7 text-brand-light/70">
                E-commerce demonstrativo de hardware construído com React, TypeScript,
                Node.js, Express, PostgreSQL e integração com Gemini AI (@google/genai)
                com memória persistente e checagem de compatibilidade.
              </p>
            </div>
          </div>

          <div className="mt-12 border-t border-surface-border pt-6 text-center text-xs text-brand-light/60">
            © 2026 Hardware Store + AI Agent · Projeto de portfólio desenvolvido por KauaCarlos1864.
          </div>
        </div>
      </footer>

      {/* Drawer lateral do Carrinho */}
      {isCartOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-surface/75 backdrop-blur-sm">
          <div className="flex h-full w-full max-w-sm flex-col rounded-l-2xl border-l border-surface-border bg-surface-card p-5 shadow-2xl shadow-brand-dark/40">
            <div className="mb-4 flex items-center justify-between border-b border-surface-border pb-4">
              <h2 className="text-xl font-bold text-white">Seu Carrinho</h2>
              <button
                type="button"
                onClick={() => setIsCartOpen(false)}
                aria-label="Fechar"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-brand-light/70 transition-colors hover:bg-surface-elevated hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-soft"
              >
                <Icon name="close" />
              </button>
            </div>

            <div className="-mr-2 flex-1 overflow-y-auto pr-2">
              {!user ? (
                <p className="rounded-2xl border border-dashed border-surface-border px-5 py-10 text-center text-sm leading-6 text-brand-light/75">
                  <button
                    onClick={() => {
                      setIsCartOpen(false);
                      openLoginModal();
                    }}
                    className="rounded font-medium text-brand-soft underline underline-offset-4 hover:text-brand-light focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-soft"
                  >
                    Faça login
                  </button>{' '}
                  para ver e gerenciar seu carrinho.
                </p>
              ) : cart.items.length === 0 ? (
                <p className="rounded-2xl border border-dashed border-surface-border px-5 py-10 text-center text-sm text-brand-light/75">Carrinho vazio.</p>
              ) : (
                <ul className="space-y-3">
                  {cart.items.map((item) => (
                    <li
                      key={item.productId}
                      className="rounded-2xl border border-surface-border bg-surface-elevated p-4 text-sm"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <p className="font-medium leading-5 text-white">{item.name}</p>
                        <span className="shrink-0 font-bold tabular-nums text-price">
                          R$ {item.subtotal.toFixed(2).replace('.', ',')}
                        </span>
                      </div>

                      <div className="mt-3 flex items-center justify-between">
                        <div className="flex items-center rounded-full border border-surface-border bg-surface p-0.5">
                          <button
                            type="button"
                            onClick={() =>
                              handleUpdateCartQuantity(item.productId, item.quantity - 1)
                            }
                            aria-label="Diminuir quantidade"
                            className="flex h-8 w-8 items-center justify-center rounded-full text-base text-brand-light transition-colors hover:bg-brand hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-soft"
                          >
                            −
                          </button>
                          <span className="min-w-8 text-center text-sm font-bold tabular-nums text-white">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              handleUpdateCartQuantity(item.productId, item.quantity + 1)
                            }
                            aria-label="Aumentar quantidade"
                            className="flex h-8 w-8 items-center justify-center rounded-full text-base text-brand-light transition-colors hover:bg-brand hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-soft"
                          >
                            +
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleRemoveFromCart(item.productId)}
                          className="rounded text-xs font-medium text-rose-300 underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-soft"
                        >
                          Remover
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="mt-4 space-y-4 border-t border-surface-border pt-4">
              <div className="flex items-baseline justify-between text-base font-bold">
                <span>Total</span>
                <span className="text-2xl font-black tabular-nums text-price">
                  R$ {cart.total.toFixed(2).replace('.', ',')}
                </span>
              </div>
              <Link
                to="/carrinho"
                onClick={() => setIsCartOpen(false)}
                className="block w-full py-3 text-center rounded-full bg-brand text-sm font-bold text-white transition-colors hover:bg-brand-hover disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-soft"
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
        className="fixed bottom-4 right-4 z-40 flex flex-col items-end gap-3 sm:bottom-6 sm:right-6"
      >
        {isChatOpen && (
          <div className="flex h-120 max-h-[calc(100dvh-7rem)] w-90 max-w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-2xl border border-surface-border bg-surface-card shadow-2xl shadow-brand-dark/50">
            <div className="flex items-center justify-between gap-3 border-b border-surface-border bg-brand-dark px-4 py-3">
              <div>
                <h2 className="text-sm font-bold text-white">Agente Personal Shopper</h2>
                <p className="text-xs text-brand-light/80">
                  {user
                    ? 'Online · Consulta estoque e compatibilidade'
                    : 'Faça login para conversar'}
                </p>
              </div>
              <div className="flex items-center gap-1">
                {user && messages.length > 1 && (
                  <button
                    type="button"
                    onClick={handleClearHistory}
                    className="rounded-full border border-brand-soft/40 px-3 py-1 text-xs text-brand-light transition-colors hover:border-rose-300 hover:text-rose-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-soft"
                  >
                    Limpar
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setIsChatOpen(false)}
                  aria-label="Fechar"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-brand-light/70 transition-colors hover:bg-surface-elevated hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-soft"
                >
                  <Icon name="close" />
                </button>
              </div>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto p-4">
              {messages.map((msg, idx) => (
                <div
                  key={idx}
                  className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'
                    }`}
                >
                  <div
                    className={`max-w-[90%] rounded-2xl px-4 py-2.5 text-sm leading-6 whitespace-pre-wrap ${msg.role === 'user'
                      ? 'rounded-br-md bg-brand text-white'
                      : 'rounded-bl-md border border-surface-border bg-surface-elevated'
                      }`}
                  >
                    {msg.role === 'assistant' ? (
                      <ReactMarkdown
                        components={{
                          strong: ({ children }) => (
                            <strong className="font-bold text-white">{children}</strong>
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
                    <span className="mt-1.5 text-[11px] text-brand-light/65">
                      Ações: {msg.actions.join(' → ')}
                    </span>
                  )}
                </div>
              ))}
              {loading && (
                <div className="w-fit animate-pulse rounded-full border border-surface-border bg-surface-elevated px-4 py-2 text-xs text-brand-light motion-reduce:animate-none">
                  Agente pensando e consultando o banco...
                </div>
              )}
            </div>

            <form
              onSubmit={handleSendMessage}
              className="flex gap-2 border-t border-surface-border p-3"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={user ? 'Ex: Quero uma GPU até R$ 2100...' : 'Entre para enviar...'}
                className="min-w-0 flex-1 rounded-full border border-surface-border bg-surface px-4 py-2.5 text-sm text-white placeholder:text-brand-light/50 outline-none transition focus:border-brand-soft focus:ring-4 focus:ring-brand/40"
              />
              <button
                type="submit"
                disabled={loading}
                className="px-5 py-2.5 rounded-full bg-brand text-sm font-bold text-white transition-colors hover:bg-brand-hover disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-soft"
              >
                {user ? 'Enviar' : 'Entrar'}
              </button>
            </form>
          </div>
        )}

        <button
          type="button"
          onClick={() => setIsChatOpen((prev) => !prev)}
          className="flex items-center gap-2.5 rounded-full border border-brand-soft/40 bg-brand px-5 py-3.5 text-sm font-bold text-white shadow-xl shadow-brand-dark/50 transition-colors hover:bg-brand-hover sm:px-6 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-soft"
        >
          <Icon name="chat" />
          <span>{isChatOpen ? 'Fechar Assistente' : 'Assistente IA'}</span>
        </button>
      </div>

      {/* Modal de Login / Cadastro */}
      {showAuthModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-surface/80 p-4 backdrop-blur-sm">
          <div className="max-h-[calc(100dvh-2rem)] w-full max-w-md overflow-y-auto rounded-2xl border border-surface-border bg-surface-card p-6 shadow-2xl shadow-brand-dark/50 sm:p-8">
            <div className="mb-6 flex items-center justify-between gap-4">
              <h2 className="text-2xl font-bold tracking-tight text-white">
                {authMode === 'login' ? 'Entrar na sua conta' : 'Criar nova conta'}
              </h2>
              <button
                onClick={() => setShowAuthModal(false)}
                aria-label="Fechar"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-brand-light/70 transition-colors hover:bg-surface-elevated hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-soft"
              >
                <Icon name="close" />
              </button>
            </div>

            {authError && (
              <div className="mb-4 rounded-xl border border-rose-400/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
                {authError}
              </div>
            )}

            <form onSubmit={handleAuthSubmit} className="space-y-4">
              {authMode === 'register' && (
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-brand-light">Nome</label>
                  <input
                    type="text"
                    required
                    value={authName}
                    onChange={(e) => setAuthName(e.target.value)}
                    className="w-full rounded-xl border border-surface-border bg-surface px-4 py-3 text-sm text-white placeholder:text-brand-light/50 outline-none transition focus:border-brand-soft focus:ring-4 focus:ring-brand/40"
                    placeholder="Seu nome"
                  />
                </div>
              )}

              <div>
                <label className="mb-1.5 block text-sm font-medium text-brand-light">E-mail</label>
                <input
                  type="email"
                  required
                  value={authEmail}
                  onChange={(e) => setAuthEmail(e.target.value)}
                  className="w-full rounded-xl border border-surface-border bg-surface px-4 py-3 text-sm text-white placeholder:text-brand-light/50 outline-none transition focus:border-brand-soft focus:ring-4 focus:ring-brand/40"
                  placeholder="voce@exemplo.com"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-brand-light">Senha</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={authPassword}
                  onChange={(e) => setAuthPassword(e.target.value)}
                  className="w-full rounded-xl border border-surface-border bg-surface px-4 py-3 text-sm text-white placeholder:text-brand-light/50 outline-none transition focus:border-brand-soft focus:ring-4 focus:ring-brand/40"
                  placeholder="Mínimo 6 caracteres"
                />
              </div>

              <button
                type="submit"
                disabled={authLoading}
                className="w-full py-3 rounded-full bg-brand text-sm font-bold text-white transition-colors hover:bg-brand-hover disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-soft"
              >
                {authLoading
                  ? 'Aguarde...'
                  : authMode === 'login'
                    ? 'Entrar'
                    : 'Cadastrar'}
              </button>
            </form>

            <p className="mt-6 text-center text-sm text-brand-light/70">
              {authMode === 'login' ? 'Não tem uma conta?' : 'Já tem uma conta?'}{' '}
              <button
                type="button"
                onClick={() => {
                  setAuthMode(authMode === 'login' ? 'register' : 'login');
                  setAuthError('');
                }}
                className="rounded font-medium text-brand-soft underline underline-offset-4 hover:text-brand-light focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-soft"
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