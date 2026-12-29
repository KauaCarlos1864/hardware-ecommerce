import { useEffect, useState, type FormEvent } from 'react';
import ReactMarkdown from 'react-markdown';

interface Product {
  id: number;
  name: string;
  description: string;
  price: number;
  stockQty: number;
  category: string;
  attributes: Record<string, string | number>;
  imageUrl?: string | null;
  avgRating?: number;
  reviewCount?: number;
}

interface Review {
  id: number;
  rating: number;
  comment: string | null;
  createdAt: string;
  userName: string;
}

interface CartItem {
  productId: number;
  name: string;
  price: number;
  quantity: number;
  subtotal: number;
}

interface ChatMessage {
  role: 'user' | 'assistant';
  text: string;
  actions?: string[];
}

interface AuthUser {
  id: number;
  name: string;
  email: string;
}

const API_URL = 'http://localhost:3001';

const WELCOME_MESSAGE: ChatMessage = {
  role: 'assistant',
  text: 'Olá! Sou o Personal Shopper da loja. Me diga que peça você procura ou peça para eu adicionar algo no seu carrinho.',
};

function renderStars(rating: number) {
  const rounded = Math.round(rating);
  return '★'.repeat(rounded) + '☆'.repeat(5 - rounded);
}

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

  // Estado do modal de produto e avaliações
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [reviewsLoading, setReviewsLoading] = useState(false);
  const [newRating, setNewRating] = useState(5);
  const [newComment, setNewComment] = useState('');
  const [reviewError, setReviewError] = useState('');
  const [reviewSubmitting, setReviewSubmitting] = useState(false);

  // Estados do catálogo, busca, carrinho e chat flutuante
  const [products, setProducts] = useState<Product[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('todos');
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

  async function fetchReviews(productId: number) {
    setReviewsLoading(true);
    try {
      const res = await fetch(`${API_URL}/api/products/${productId}/reviews`);
      if (res.ok) {
        const data = await res.json();
        setReviews(data);
      }
    } finally {
      setReviewsLoading(false);
    }
  }

  async function openProductModal(product: Product) {
    setSelectedProduct(product);
    setReviewError('');
    setNewRating(5);
    setNewComment('');
    await fetchReviews(product.id);
  }

  async function handleReviewSubmit(e: FormEvent) {
    e.preventDefault();
    if (!selectedProduct) return;

    if (!token) {
      setShowAuthModal(true);
      return;
    }

    setReviewError('');
    setReviewSubmitting(true);

    try {
      const res = await fetch(`${API_URL}/api/products/${selectedProduct.id}/reviews`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          rating: newRating,
          comment: newComment.trim(),
        }),
      });

      if (res.status === 401) {
        handleLogout();
        setShowAuthModal(true);
        throw new Error('Sua sessão expirou. Faça login novamente.');
      }

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Erro ao salvar avaliação.');
      }

      setNewComment('');
      await fetchReviews(selectedProduct.id);
      await fetchProducts();

      setSelectedProduct((prev) => {
        if (!prev) return null;
        return prev;
      });
    } catch (err) {
      setReviewError(err instanceof Error ? err.message : 'Erro ao enviar avaliação.');
    } finally {
      setReviewSubmitting(false);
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

  useEffect(() => {
    if (selectedProduct) {
      const updated = products.find((p) => p.id === selectedProduct.id);
      if (updated) {
        setSelectedProduct(updated);
      }
    }
  }, [products]);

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
      setShowAuthModal(true);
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
        setShowAuthModal(true);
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

  // Categorias geradas automaticamente a partir do banco
  const categories = ['todos', ...Array.from(new Set(products.map((p) => p.category)))];

  // Produtos filtrados por aba e busca
  const filteredProducts = products.filter((product) => {
    const matchesCategory =
      selectedCategory === 'todos' || product.category === selectedCategory;

    const query = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !query ||
      product.name.toLowerCase().includes(query) ||
      product.description.toLowerCase().includes(query) ||
      product.category.toLowerCase().includes(query);

    return matchesCategory && matchesSearch;
  });

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <header className="border-b border-slate-800 bg-slate-900/80 px-6 py-4 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4">
          <h1 className="text-xl font-bold tracking-tight text-cyan-400">
            Hardware Store + AI Agent
          </h1>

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
                onClick={() => {
                  setAuthMode('login');
                  setAuthError('');
                  setShowAuthModal(true);
                }}
                className="rounded-full bg-cyan-600 px-4 py-1.5 text-sm font-medium text-white hover:bg-cyan-500"
              >
                Entrar / Cadastrar
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Hero Banner */}
      <section className="border-b border-slate-800 bg-gradient-to-br from-slate-900 via-slate-950 to-cyan-950/40">
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-8 px-6 py-12 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <span className="inline-block rounded-full border border-cyan-500/30 bg-cyan-500/10 px-3 py-1 text-xs font-medium text-cyan-300">
              Hardware Store + Gemini AI
            </span>
            <h2 className="mt-4 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
              Monte seu PC com compatibilidade verificada por uma agente pessoal.
            </h2>
            <p className="mt-3 max-w-2xl text-sm text-slate-300 sm:text-base">
              Explore processadores, placas-mãe, placas de vídeo, memórias e SSDs. Nosso
              Personal Shopper consulta o estoque em tempo real e verifica socket, DDR e
              compatibilidade antes de adicionar ao carrinho.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => {
                  document.getElementById('catalogo')?.scrollIntoView({ behavior: 'smooth' });
                }}
                className="rounded-lg bg-cyan-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-cyan-500"
              >
                Explorar catálogo
              </button>
              <button
                type="button"
                onClick={() => setIsChatOpen(true)}
                className="rounded-lg border border-slate-700 bg-slate-900/80 px-5 py-2.5 text-sm font-semibold text-slate-100 transition hover:border-cyan-500/60 hover:text-cyan-300"
              >
                Falar com o Assistente IA
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
              <p className="text-2xl font-bold text-cyan-400">{products.length}</p>
              <p className="mt-1 text-xs text-slate-400">Produtos em catálogo</p>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
              <p className="text-2xl font-bold text-emerald-400">Smart</p>
              <p className="mt-1 text-xs text-slate-400">Checagem de socket &amp; DDR</p>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
              <p className="text-2xl font-bold text-amber-400">1–5★</p>
              <p className="mt-1 text-xs text-slate-400">Avaliações dos clientes</p>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
              <p className="text-2xl font-bold text-white">24/7</p>
              <p className="mt-1 text-xs text-slate-400">Personal Shopper IA</p>
            </div>
          </div>
        </div>
      </section>

      <main className="mx-auto max-w-7xl p-6">
        {/* Catálogo de Hardware em largura total */}
        <section id="catalogo" className="scroll-mt-6">
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <h2 className="text-lg font-semibold text-slate-200">Catálogo de Hardware</h2>

            {/* Barra de pesquisa */}
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar peça (ex: Ryzen, RTX, AM5...)"
              className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3.5 py-2 text-sm text-white outline-none focus:border-cyan-500 sm:w-72"
            />
          </div>

          {/* Abas de categoria */}
          <div className="mb-5 flex flex-wrap gap-2">
            {categories.map((cat) => {
              const isActive = selectedCategory === cat;
              const label = cat === 'todos' ? 'Todos' : cat.replace(/-/g, ' ');
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-medium uppercase tracking-wide transition ${
                    isActive
                      ? 'bg-cyan-600 text-white'
                      : 'border border-slate-700 bg-slate-900 text-slate-300 hover:border-cyan-500/60 hover:text-white'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>

          {filteredProducts.length === 0 ? (
            <div className="rounded-xl border border-slate-800 bg-slate-900 p-8 text-center text-sm text-slate-400">
              Nenhum produto encontrado para "{searchQuery}".
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {filteredProducts.map((product) => (
                <div
                  key={product.id}
                  onClick={() => openProductModal(product)}
                  className="flex cursor-pointer flex-col justify-between overflow-hidden rounded-xl border border-slate-800 bg-slate-900 transition hover:border-cyan-500/60"
                >
                  <div>
                    {/* Imagem do produto */}
                    <div className="relative h-40 w-full overflow-hidden bg-slate-800">
                      {product.imageUrl ? (
                        <img
                          src={product.imageUrl}
                          alt={product.name}
                          className="h-full w-full bg-white object-contain p-2"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-xs uppercase tracking-widest text-slate-500">
                          Sem imagem
                        </div>
                      )}
                      <span className="absolute left-3 top-3 rounded bg-slate-900/90 px-2 py-0.5 text-[11px] font-medium uppercase tracking-wide text-cyan-300 backdrop-blur">
                        {product.category}
                      </span>
                    </div>

                    <div className="p-4">
                      <h3 className="font-semibold text-white">{product.name}</h3>

                      {/* Avaliação média */}
                      <div className="mt-1 flex items-center gap-1.5 text-xs">
                        <span className="text-amber-400">
                          {renderStars(product.avgRating ?? 0)}
                        </span>
                        <span className="text-slate-400">
                          {(product.reviewCount ?? 0) > 0
                            ? `${(product.avgRating ?? 0).toFixed(1)} (${product.reviewCount})`
                            : 'Sem avaliações'}
                        </span>
                      </div>

                      <p className="mt-2 line-clamp-2 text-sm text-slate-400">
                        {product.description}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between border-t border-slate-800 px-4 py-3">
                    <span className="text-lg font-bold text-emerald-400">
                      R$ {product.price.toFixed(2).replace('.', ',')}
                    </span>
                    <div className="flex items-center gap-3">
                      <span className="text-xs text-slate-400">
                        Estoque: {product.stockQty} un.
                      </span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          openProductModal(product);
                        }}
                        className="rounded-lg border border-slate-700 px-2.5 py-1 text-xs text-cyan-300 hover:border-cyan-500"
                      >
                        Avaliar
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>

      {/* Footer */}
      <footer className="mt-12 border-t border-slate-800 bg-slate-900/60">
        <div className="mx-auto max-w-7xl px-6 py-10">
          <div className="grid grid-cols-1 gap-8 sm:grid-cols-3">
            {/* Coluna 1: Categorias */}
            <div>
              <h3 className="text-sm font-semibold uppercase tracking-wider text-white">
                Categorias
              </h3>
              <ul className="mt-3 space-y-2 text-sm text-slate-400">
                {categories.map((cat) => (
                  <li key={cat}>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedCategory(cat);
                        document
                          .getElementById('catalogo')
                          ?.scrollIntoView({ behavior: 'smooth' });
                      }}
                      className="capitalize transition hover:text-cyan-400"
                    >
                      {cat === 'todos' ? 'Todos os produtos' : cat.replace(/-/g, ' ')}
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            {/* Coluna 2: Minha Conta */}
            <div>
              <h3 className="text-sm font-semibold uppercase tracking-wider text-white">
                Minha Conta
              </h3>
              <ul className="mt-3 space-y-2 text-sm text-slate-400">
                <li>
                  <button
                    type="button"
                    onClick={() => setIsCartOpen(true)}
                    className="transition hover:text-cyan-400"
                  >
                    Seu carrinho
                  </button>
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
                      onClick={() => {
                        setAuthMode('login');
                        setAuthError('');
                        setShowAuthModal(true);
                      }}
                      className="transition hover:text-cyan-400"
                    >
                      Entrar / Cadastrar
                    </button>
                  )}
                </li>
              </ul>
            </div>

            {/* Coluna 3: Sobre o Projeto */}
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
                      setShowAuthModal(true);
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
                <ul className="space-y-2">
                  {cart.items.map((item) => (
                    <li
                      key={item.productId}
                      className="flex items-center justify-between rounded-lg bg-slate-800/60 px-3 py-2 text-sm"
                    >
                      <div>
                        <p className="font-medium text-white">{item.name}</p>
                        <p className="text-xs text-slate-400">Qtd: {item.quantity}</p>
                      </div>
                      <span className="font-semibold text-emerald-400">
                        R$ {item.subtotal.toFixed(2).replace('.', ',')}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="mt-4 flex items-center justify-between border-t border-slate-800 pt-3 font-bold">
              <span>Total</span>
              <span className="text-emerald-400">
                R$ {cart.total.toFixed(2).replace('.', ',')}
              </span>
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
          <div className="flex h-[480px] w-[360px] max-w-[92vw] flex-col overflow-hidden rounded-2xl border border-slate-700 bg-slate-900 shadow-2xl">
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

      {/* Modal de Produto + Avaliações */}
      {selectedProduct && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-800 bg-slate-900 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 px-6 py-4">
              <div>
                <span className="text-xs uppercase tracking-wide text-cyan-400">
                  {selectedProduct.category}
                </span>
                <h2 className="text-lg font-bold text-white">{selectedProduct.name}</h2>
              </div>
              <button
                onClick={() => setSelectedProduct(null)}
                className="text-slate-400 hover:text-white"
              >
                ✕
              </button>
            </div>

            <div className="space-y-6 overflow-y-auto p-6">
              {/* Detalhes principais */}
              <div className="flex flex-col gap-4 sm:flex-row">
                <div className="h-44 w-full shrink-0 overflow-hidden rounded-xl bg-slate-800 sm:w-56">
                  {selectedProduct.imageUrl ? (
                    <img
                      src={selectedProduct.imageUrl}
                      alt={selectedProduct.name}
                      className="h-full w-full bg-white object-contain p-2"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-xs uppercase text-slate-500">
                      Sem imagem
                    </div>
                  )}
                </div>

                <div className="flex flex-col justify-between">
                  <div>
                    <p className="text-sm text-slate-300">{selectedProduct.description}</p>
                    <div className="mt-3 flex items-center gap-2 text-sm">
                      <span className="text-amber-400">
                        {renderStars(selectedProduct.avgRating ?? 0)}
                      </span>
                      <span className="text-slate-400">
                        {(selectedProduct.reviewCount ?? 0) > 0
                          ? `${(selectedProduct.avgRating ?? 0).toFixed(1)} de 5 (${selectedProduct.reviewCount} avaliações)`
                          : 'Nenhuma avaliação ainda'}
                      </span>
                    </div>
                  </div>

                  <div className="mt-4">
                    <span className="text-2xl font-bold text-emerald-400">
                      R$ {selectedProduct.price.toFixed(2).replace('.', ',')}
                    </span>
                    <p className="text-xs text-slate-400">
                      Estoque disponível: {selectedProduct.stockQty} un.
                    </p>
                  </div>
                </div>
              </div>

              {/* Formulário de avaliação */}
              <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
                <h3 className="mb-3 text-sm font-semibold text-white">
                  Deixe sua avaliação
                </h3>

                {!user ? (
                  <p className="text-sm text-slate-400">
                    <button
                      onClick={() => setShowAuthModal(true)}
                      className="text-cyan-400 underline hover:text-cyan-300"
                    >
                      Faça login
                    </button>{' '}
                    para avaliar este produto.
                  </p>
                ) : (
                  <form onSubmit={handleReviewSubmit} className="space-y-3">
                    {reviewError && (
                      <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
                        {reviewError}
                      </div>
                    )}

                    <div className="flex items-center gap-1">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          onClick={() => setNewRating(star)}
                          className={`text-2xl transition ${
                            star <= newRating ? 'text-amber-400' : 'text-slate-600'
                          }`}
                        >
                          ★
                        </button>
                      ))}
                      <span className="ml-2 text-xs text-slate-400">
                        {newRating} de 5
                      </span>
                    </div>

                    <textarea
                      value={newComment}
                      onChange={(e) => setNewComment(e.target.value)}
                      rows={3}
                      placeholder="Conte o que achou do desempenho, acabamento ou custo-benefício..."
                      className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white outline-none focus:border-cyan-500"
                    />

                    <button
                      type="submit"
                      disabled={reviewSubmitting}
                      className="rounded-lg bg-cyan-600 px-4 py-2 text-sm font-medium text-white hover:bg-cyan-500 disabled:opacity-50"
                    >
                      {reviewSubmitting ? 'Salvando...' : 'Publicar avaliação'}
                    </button>
                  </form>
                )}
              </div>

              {/* Lista de avaliações */}
              <div>
                <h3 className="mb-3 text-sm font-semibold text-white">
                  Avaliações dos clientes ({reviews.length})
                </h3>

                {reviewsLoading ? (
                  <p className="text-sm text-slate-400">Carregando avaliações...</p>
                ) : reviews.length === 0 ? (
                  <p className="text-sm text-slate-500">
                    Seja o primeiro a avaliar este produto.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {reviews.map((rev) => (
                      <div
                        key={rev.id}
                        className="rounded-xl border border-slate-800 bg-slate-800/40 p-3.5"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-medium text-white">
                            {rev.userName}
                          </span>
                          <span className="text-xs text-slate-400">
                            {new Date(rev.createdAt).toLocaleDateString('pt-BR')}
                          </span>
                        </div>
                        <div className="mt-1 text-xs text-amber-400">
                          {renderStars(rev.rating)}
                        </div>
                        {rev.comment && (
                          <p className="mt-2 text-sm text-slate-300">{rev.comment}</p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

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