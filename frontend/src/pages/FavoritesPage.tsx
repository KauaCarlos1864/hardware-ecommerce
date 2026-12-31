import { Link } from 'react-router-dom';
import { type Product } from '../types';
import { ProductCard } from '../components/ProductCard';

interface FavoritesPageProps {
  products: Product[];
  favoriteIds: number[];
  onToggleFavorite: (productId: number) => void;
}

export function FavoritesPage({
  products,
  favoriteIds,
  onToggleFavorite,
}: FavoritesPageProps) {
  const favoriteProducts = products.filter((p) => favoriteIds.includes(p.id));

  return (
    <main className="mx-auto max-w-7xl space-y-8 px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-surface-border pb-6">
        <div>
          <h1 className="text-3xl font-black tracking-tight text-white">Meus Favoritos</h1>
          <p className="mt-2 text-sm text-brand-light/70">
            {favoriteProducts.length}{' '}
            {favoriteProducts.length === 1 ? 'produto salvo' : 'produtos salvos'}
          </p>
        </div>
        <Link
          to="/produtos"
          className="rounded text-sm font-bold text-brand-soft underline-offset-4 hover:text-brand-light hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-soft"
        >
          ← Explorar catálogo
        </Link>
      </div>

      {favoriteProducts.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-surface-border bg-surface-card px-6 py-16 text-center">
          <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-brand/30 text-brand-soft">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-8 w-8"
              aria-hidden="true"
            >
              <path d="M12 20s-8-4.6-8-10.7A4.6 4.6 0 0 1 12 6.4a4.6 4.6 0 0 1 8 2.9C20 15.4 12 20 12 20Z" />
            </svg>
          </span>
          <h2 className="mt-5 text-xl font-bold text-white">
            Sua lista de favoritos está vazia
          </h2>
          <p className="mt-2 text-sm text-brand-light/70">
            Clique no coração em qualquer produto para salvá-lo aqui.
          </p>
          <Link
            to="/produtos"
            className="mt-7 inline-block rounded-full bg-brand px-6 py-3 text-sm font-bold text-white transition-colors hover:bg-brand-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-soft"
          >
            Ver produtos
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {favoriteProducts.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              isFavorite={true}
              onToggleFavorite={onToggleFavorite}
            />
          ))}
        </div>
      )}
    </main>
  );
}
