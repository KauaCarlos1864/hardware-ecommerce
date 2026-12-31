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
      className="flex flex-col justify-between overflow-hidden rounded-xl border border-slate-800 bg-slate-900 transition hover:border-brand-soft/60"
    >
      <div>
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

          <span className="absolute left-3 top-3 rounded bg-slate-900/90 px-2 py-0.5 text-[11px] font-medium uppercase tracking-wide text-brand-light backdrop-blur">
            {product.category}
          </span>

          <div className="absolute right-3 top-3 flex items-center gap-1.5">
            {hasDiscount && (
              <span className="rounded-md bg-rose-600 px-2 py-0.5 text-[11px] font-bold tracking-wide text-white shadow">
                -{discountPercent}%
              </span>
            )}
            {onToggleFavorite && (
              <button
                type="button"
                onClick={handleFavoriteClick}
                aria-label={isFavorite ? 'Remover dos favoritos' : 'Adicionar aos favoritos'}
                title={isFavorite ? 'Remover dos favoritos' : 'Adicionar aos favoritos'}
                className={`flex h-7 w-7 items-center justify-center rounded-full border backdrop-blur transition hover:scale-110 ${
                  isFavorite
                    ? 'border-rose-500/60 bg-slate-900/90 text-rose-400'
                    : 'border-slate-700 bg-slate-900/80 text-slate-200 hover:border-rose-400/60 hover:text-rose-400'
                }`}
              >
                {isFavorite ? '♥' : '♡'}
              </button>
            )}
          </div>
        </div>

        <div className="p-4">
          <h3 className="font-semibold text-white">{product.name}</h3>

          <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-slate-400">
            <StarRating rating={product.avgRating ?? 0} sizeClass="text-xs" />
            <span className="font-medium text-slate-200">
              {(product.reviewCount ?? 0) > 0
                ? (product.avgRating ?? 0).toFixed(1)
                : '0.0'}
            </span>
            <span>({product.reviewCount ?? 0})</span>
            <span className="text-slate-600">•</span>
            <span>{product.soldCount ?? 0} vendidos</span>
          </div>

          <p className="mt-2 line-clamp-2 text-sm text-slate-400">
            {product.description}
          </p>
        </div>
      </div>

      <div className="flex items-end justify-between border-t border-slate-800 px-4 py-3">
        <div>
          {originalPrice !== null && (
            <p className="text-xs text-slate-500 line-through">
              R$ {originalPrice.toFixed(2).replace('.', ',')}
            </p>
          )}
          <span className="text-lg font-bold text-emerald-400">
            R$ {product.price.toFixed(2).replace('.', ',')}
          </span>
        </div>
        <span className="text-xs text-slate-400">
          Estoque: {product.stockQty} un.
        </span>
      </div>
    </Link>
  );
}
