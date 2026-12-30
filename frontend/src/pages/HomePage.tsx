import { Link } from 'react-router-dom';
import { type Product } from '../types';
import { ProductCard } from '../components/ProductCard';

interface HomePageProps {
  products: Product[];
  categories: string[];
  onOpenChat: () => void;
}

export function HomePage({ products, categories, onOpenChat }: HomePageProps) {
  const featured = products.slice(0, 4);
  const featuredIds = new Set(featured.map((p) => p.id));

  // Promoções: prioriza os 4 mais baratos que não estejam em Destaques
  const promotions = [...products]
    .filter((p) => !featuredIds.has(p.id))
    .sort((a, b) => a.price - b.price)
    .slice(0, 4);
  const promoIds = new Set(promotions.map((p) => p.id));

  // Custo-benefício: 4 produtos bem avaliados/intermediários que ainda não apareceram
  const bestValue = [...products]
    .filter((p) => !featuredIds.has(p.id) && !promoIds.has(p.id))
    .sort((a, b) => (b.avgRating ?? 0) - (a.avgRating ?? 0) || a.price - b.price)
    .slice(0, 4);

  const totalSold = products.reduce((acc, p) => acc + (p.soldCount ?? 0), 0);

  return (
    <div>
      {/* Hero Banner */}
      <section className="border-b border-slate-800 bg-gradient-to-br from-slate-900 via-slate-950 to-cyan-950/40">
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-8 px-6 py-12 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <span className="inline-block rounded-full border border-cyan-500/30 bg-cyan-500/10 px-3 py-1 text-xs font-medium text-cyan-300">
              Hardware Store + Gemini AI
            </span>
            <h2 className="mt-4 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
              Monte seu PC com compatibilidade verificada por um agente pessoal.
            </h2>
            <p className="mt-3 max-w-2xl text-sm text-slate-300 sm:text-base">
              Explore processadores, placas-mãe, placas de vídeo, memórias e SSDs. Nosso
              Personal Shopper consulta o estoque em tempo real e verifica socket, DDR e
              compatibilidade antes de adicionar ao carrinho.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                to="/produtos"
                className="rounded-lg bg-cyan-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-cyan-500"
              >
                Explorar catálogo
              </Link>
              <button
                type="button"
                onClick={onOpenChat}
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
              <p className="text-2xl font-bold text-amber-400">{totalSold}</p>
              <p className="mt-1 text-xs text-slate-400">Unidades vendidas</p>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
              <p className="text-2xl font-bold text-white">24/7</p>
              <p className="mt-1 text-xs text-slate-400">Personal Shopper IA</p>
            </div>
          </div>
        </div>
      </section>

      <main className="mx-auto max-w-7xl space-y-10 p-6">
        {/* Atalhos de Categoria */}
        <section>
          <h2 className="mb-4 text-lg font-semibold text-slate-200">
            Navegue por categoria
          </h2>
          <div className="flex flex-wrap gap-2">
            {categories
              .filter((c) => c !== 'todos')
              .map((cat) => (
                <Link
                  key={cat}
                  to={`/produtos?categoria=${encodeURIComponent(cat)}`}
                  className="rounded-full border border-slate-700 bg-slate-900 px-4 py-2 text-xs font-medium uppercase tracking-wide text-slate-200 transition hover:border-cyan-500 hover:text-cyan-300"
                >
                  {cat.replace(/-/g, ' ')}
                </Link>
              ))}
          </div>
        </section>

        {/* 1. Promoções */}
        <section>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-slate-200">Promoções</h2>
            <Link
              to="/produtos"
              className="text-sm font-medium text-cyan-400 hover:text-cyan-300"
            >
              Ver todos →
            </Link>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {promotions.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>

        {/* 2. Custo-benefício */}
        <section>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-slate-200">Custo-benefício</h2>
            <Link
              to="/produtos"
              className="text-sm font-medium text-cyan-400 hover:text-cyan-300"
            >
              Ver todos →
            </Link>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {bestValue.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>

        {/* 3. Destaques */}
        <section>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-slate-200">Destaques</h2>
            <Link
              to="/produtos"
              className="text-sm font-medium text-cyan-400 hover:text-cyan-300"
            >
              Ver todos →
            </Link>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {featured.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
