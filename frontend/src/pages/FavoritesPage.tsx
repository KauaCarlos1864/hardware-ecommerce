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
    <main className="mx-auto max-w-7xl space-y-6 px-6 py-10">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Meus Favoritos</h1>
          <p className="mt-1 text-sm text-slate-400">
            {favoriteProducts.length}{' '}
            {favoriteProducts.length === 1 ? 'produto salvo' : 'produtos salvos'}
          </p>
        </div>
        <Link
          to="/produtos"
          className="text-sm font-medium text-brand-soft hover:text-brand-light"
        >
          ← Explorar catálogo
        </Link>
      </div>

      {favoriteProducts.length === 0 ? (
        <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-10 text-center">
          <p className="text-4xl">♡</p>
          <h2 className="mt-3 text-lg font-semibold text-white">
            Sua lista de favoritos está vazia
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            Clique no coração em qualquer produto para salvá-lo aqui.
          </p>
          <Link
            to="/produtos"
            className="mt-5 inline-block rounded-lg bg-brand px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-hover"
          >
            Ver produtos
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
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
