import { type MouseEvent } from 'react';
import { Link } from 'react-router-dom';
import { type Product } from '../types';
import { StarRating } from './StarRating';

interface ProductCardProps {
  product: Product;
  discountPercent?: number;
  isFavorite?: boolean;
  onToggleFavorite?: (productId: number) => void;
}

export function ProductCard({
  product,
  discountPercent,
  isFavorite = false,
  onToggleFavorite,
}: ProductCardProps) {
  const hasDiscount = typeof discountPercent === 'number' && discountPercent > 0;
  const originalPrice = hasDiscount
    ? product.price / (1 - discountPercent / 100)
    : null;

  function handleFavoriteClick(e: MouseEvent<HTMLButtonElement>) {
    e.preventDefault();
    e.stopPropagation();
    onToggleFavorite?.(product.id);
  }

  return (
    <Link
      to={`/produto/${product.id}`}
      className="group flex flex-col justify-between overflow-hidden rounded-2xl border border-surface-border bg-surface-card transition duration-200 hover:-translate-y-1 hover:border-brand-soft/60 hover:shadow-xl hover:shadow-brand-dark/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-soft motion-reduce:transition-none motion-reduce:hover:translate-y-0"
    >
      <div>
        <div className="relative h-44 w-full overflow-hidden bg-surface-elevated">
          {product.imageUrl ? (
            <img
              src={product.imageUrl}
              alt={product.name}
              className="h-full w-full bg-white object-contain p-4 transition-transform duration-300 group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-sm text-brand-light/60">
              Sem imagem
            </div>
          )}

          <span className="absolute left-3 top-3 max-w-[calc(100%-4.5rem)] truncate rounded-full border border-surface-border bg-surface/90 px-3 py-1 text-xs font-medium capitalize text-brand-light backdrop-blur">
            {product.category}
          </span>

          {onToggleFavorite && (
            <button
              type="button"
              onClick={handleFavoriteClick}
              aria-label={isFavorite ? 'Remover dos favoritos' : 'Adicionar aos favoritos'}
              title={isFavorite ? 'Remover dos favoritos' : 'Adicionar aos favoritos'}
              className={`absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full border backdrop-blur transition hover:scale-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-soft motion-reduce:hover:scale-100 ${
                isFavorite
                  ? 'border-rose-400/60 bg-surface/90 text-rose-400'
                  : 'border-surface-border bg-surface/85 text-brand-light hover:border-rose-400/60 hover:text-rose-300'
              }`}
            >
              <svg
                viewBox="0 0 24 24"
                fill={isFavorite ? 'currentColor' : 'none'}
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-5 w-5"
                aria-hidden="true"
              >
                <path d="M12 20s-8-4.6-8-10.7A4.6 4.6 0 0 1 12 6.4a4.6 4.6 0 0 1 8 2.9C20 15.4 12 20 12 20Z" />
              </svg>
            </button>
          )}

          {hasDiscount && (
            <span className="absolute bottom-3 right-3 rounded-full bg-accent px-3 py-1 text-xs font-black text-surface shadow-md">
              -{discountPercent}%
            </span>
          )}
        </div>

        <div className="p-5">
          <h3 className="text-base font-bold leading-snug text-white transition-colors group-hover:text-brand-light">{product.name}</h3>

          <div className="mt-2 flex flex-wrap items-center gap-1.5 text-xs text-brand-light/70">
            <StarRating rating={product.avgRating ?? 0} sizeClass="text-xs" />
            <span className="font-bold text-white">
              {(product.reviewCount ?? 0) > 0
                ? (product.avgRating ?? 0).toFixed(1)
                : '0.0'}
            </span>
            <span>({product.reviewCount ?? 0})</span>
            <span className="text-brand-soft/60" aria-hidden="true">•</span>
            <span>{product.soldCount ?? 0} vendidos</span>
          </div>

          <p className="mt-3 line-clamp-2 text-sm leading-6 text-brand-light/70">
            {product.description}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-end justify-between gap-2 border-t border-surface-border px-5 py-4">
        <div>
          {originalPrice !== null && (
            <p className="text-xs text-brand-light/55 line-through">
              R$ {originalPrice.toFixed(2).replace('.', ',')}
            </p>
          )}
          <span className="text-2xl font-black tracking-tight tabular-nums text-price">
            R$ {product.price.toFixed(2).replace('.', ',')}
          </span>
        </div>
        <span className="rounded-full bg-surface-elevated px-3 py-1 text-xs text-brand-light/80">
          Estoque: {product.stockQty} un.
        </span>
      </div>
    </Link>
  );
}
