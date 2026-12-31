import { Link } from 'react-router-dom';
import { type Product } from '../types';
import { ProductCard } from '../components/ProductCard';
import { ProductCardSkeleton } from '../components/ProductCardSkeleton';

interface HomePageProps {
  products: Product[];
  categories: string[];
  isLoading: boolean;
  favoriteIds: number[];
  onToggleFavorite: (productId: number) => void;
  onOpenChat: () => void;
}

const PROMO_DISCOUNTS = [20, 15, 25, 18];

export function HomePage({
  products,
  categories,
  isLoading,
  favoriteIds,
  onToggleFavorite,
  onOpenChat,
}: HomePageProps) {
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
      <section className="border-b border-surface-border bg-linear-to-br from-surface-card via-surface to-brand-dark/60">
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-10 px-4 py-14 sm:px-6 lg:grid-cols-3 lg:py-20">
          <div className="lg:col-span-2">
            <span className="inline-block rounded-full border border-brand-soft/30 bg-brand/30 px-4 py-1.5 text-xs font-medium text-brand-light">
              Hardware Store + Gemini AI
            </span>
            <h2 className="mt-5 max-w-2xl text-4xl font-black leading-[1.1] tracking-tight text-balance text-white sm:text-5xl">
              Monte seu PC com compatibilidade verificada por um agente pessoal.
            </h2>
            <p className="mt-5 max-w-xl text-base leading-7 text-brand-light/80">
              Explore processadores, placas-mãe, placas de vídeo, memórias e SSDs. Nosso
              Personal Shopper consulta o estoque em tempo real e verifica socket, DDR e
              compatibilidade antes de adicionar ao carrinho.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                to="/produtos"
                className="rounded-full bg-brand px-6 py-3 text-sm font-bold text-white transition-colors hover:bg-brand-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-soft"
              >
                Explorar catálogo
              </Link>
              <button
                type="button"
                onClick={onOpenChat}
                className="rounded-full border border-brand-soft/40 bg-surface-card px-6 py-3 text-sm font-bold text-brand-light transition-colors hover:border-brand-soft hover:bg-surface-elevated hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-soft"
              >
                Falar com o Assistente IA
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-2xl border border-surface-border bg-surface-card/80 p-5">
              <p className="text-3xl font-black tabular-nums text-brand-soft">
                {isLoading ? '—' : products.length}
              </p>
              <p className="mt-2 text-sm leading-5 text-brand-light/70">Produtos em catálogo</p>
            </div>
            <div className="rounded-2xl border border-surface-border bg-surface-card/80 p-5">
              <p className="text-3xl font-black text-price">Smart</p>
              <p className="mt-2 text-sm leading-5 text-brand-light/70">Checagem de socket &amp; DDR</p>
            </div>
            <div className="rounded-2xl border border-surface-border bg-surface-card/80 p-5">
              <p className="text-3xl font-black tabular-nums text-accent">
                {isLoading ? '—' : totalSold}
              </p>
              <p className="mt-2 text-sm leading-5 text-brand-light/70">Unidades vendidas</p>
            </div>
            <div className="rounded-2xl border border-surface-border bg-surface-card/80 p-5">
              <p className="text-3xl font-black text-white">24/7</p>
              <p className="mt-2 text-sm leading-5 text-brand-light/70">Personal Shopper IA</p>
            </div>
          </div>
        </div>
      </section>

      <main className="mx-auto max-w-7xl space-y-16 px-4 py-12 sm:px-6">
        {/* Atalhos de Categoria */}
        <section>
          <h2 className="mb-5 text-2xl font-bold tracking-tight text-white">
            Navegue por categoria
          </h2>
          <div className="flex flex-wrap gap-2">
            {isLoading
              ? Array.from({ length: 6 }).map((_, i) => (
                  <div
                    key={i}
                    className="h-10 w-28 animate-pulse rounded-full border border-surface-border bg-surface-card motion-reduce:animate-none"
                  />
                ))
              : categories
                  .filter((c) => c !== 'todos')
                  .map((cat) => (
                    <Link
                      key={cat}
                      to={`/produtos?categoria=${encodeURIComponent(cat)}`}
                      className="rounded-full border px-4 py-2 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-soft border-surface-border bg-surface-card text-brand-light hover:border-brand-soft/60 hover:bg-surface-elevated hover:text-white"
                    >
                      <span className="inline-block first-letter:uppercase">{cat.replace(/-/g, ' ')}</span>
                    </Link>
                  ))}
          </div>
        </section>

        {/* 1. Promoções */}
        <section>
          <div className="mb-6 flex items-end justify-between gap-4">
            <h2 className="text-2xl font-bold tracking-tight text-white">Promoções</h2>
            <Link
              to="/produtos"
              className="shrink-0 rounded text-sm font-bold text-brand-soft underline-offset-4 hover:text-brand-light hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-soft"
            >
              Ver todos →
            </Link>
          </div>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {isLoading
              ? Array.from({ length: 4 }).map((_, i) => <ProductCardSkeleton key={i} />)
              : promotions.map((product, index) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    discountPercent={PROMO_DISCOUNTS[index % PROMO_DISCOUNTS.length]}
                    isFavorite={favoriteIds.includes(product.id)}
                    onToggleFavorite={onToggleFavorite}
                  />
                ))}
          </div>
        </section>

        {/* 2. Custo-benefício */}
        <section>
          <div className="mb-6 flex items-end justify-between gap-4">
            <h2 className="text-2xl font-bold tracking-tight text-white">Custo-benefício</h2>
            <Link
              to="/produtos"
              className="shrink-0 rounded text-sm font-bold text-brand-soft underline-offset-4 hover:text-brand-light hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-soft"
            >
              Ver todos →
            </Link>
          </div>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {isLoading
              ? Array.from({ length: 4 }).map((_, i) => <ProductCardSkeleton key={i} />)
              : bestValue.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    isFavorite={favoriteIds.includes(product.id)}
                    onToggleFavorite={onToggleFavorite}
                  />
                ))}
          </div>
        </section>

        {/* 3. Destaques */}
        <section>
          <div className="mb-6 flex items-end justify-between gap-4">
            <h2 className="text-2xl font-bold tracking-tight text-white">Destaques</h2>
            <Link
              to="/produtos"
              className="shrink-0 rounded text-sm font-bold text-brand-soft underline-offset-4 hover:text-brand-light hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-soft"
            >
              Ver todos →
            </Link>
          </div>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {isLoading
              ? Array.from({ length: 4 }).map((_, i) => <ProductCardSkeleton key={i} />)
              : featured.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    isFavorite={favoriteIds.includes(product.id)}
                    onToggleFavorite={onToggleFavorite}
                  />
                ))}
          </div>
        </section>
      </main>
    </div>
  );
}
