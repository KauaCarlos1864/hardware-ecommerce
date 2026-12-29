import { Link } from 'react-router-dom';
import { type Product, renderStars } from '../types';

interface ProductCardProps {
  product: Product;
}

export function ProductCard({ product }: ProductCardProps) {
  return (
    <Link
      to={`/produto/${product.id}`}
      className="flex flex-col justify-between overflow-hidden rounded-xl border border-slate-800 bg-slate-900 transition hover:border-cyan-500/60"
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
          <span className="absolute left-3 top-3 rounded bg-slate-900/90 px-2 py-0.5 text-[11px] font-medium uppercase tracking-wide text-cyan-300 backdrop-blur">
            {product.category}
          </span>
        </div>

        <div className="p-4">
          <h3 className="font-semibold text-white">{product.name}</h3>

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
        <span className="text-xs text-slate-400">
          Estoque: {product.stockQty} un.
        </span>
      </div>
    </Link>
  );
}
