import { useEffect, useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  API_URL,
  type AuthUser,
  type Product,
  type Review,
} from '../types';
import { StarRating } from '../components/StarRating';

interface ProductDetailPageProps {
  products: Product[];
  token: string | null;
  user: AuthUser | null;
  onRequireAuth: () => void;
  onLogout: () => void;
  onRefreshProducts: () => Promise<void>;
  onAddToCart: (productId: number, quantity?: number) => Promise<void>;
}

export function ProductDetailPage({
  products,
  token,
  user,
  onRequireAuth,
  onLogout,
  onRefreshProducts,
  onAddToCart,
}: ProductDetailPageProps) {
  const { id } = useParams();
  const product = products.find((p) => p.id === Number(id));
  const categories = Array.from(new Set(products.map((p) => p.category)));

  const [qty, setQty] = useState(1);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [reviewsLoading, setReviewsLoading] = useState(false);
  const [newRating, setNewRating] = useState(5);
  const [newComment, setNewComment] = useState('');
  const [reviewError, setReviewError] = useState('');
  const [reviewSubmitting, setReviewSubmitting] = useState(false);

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

  useEffect(() => {
    if (product) {
      setQty(1);
      fetchReviews(product.id);
    }
  }, [product?.id]);

  async function handleReviewSubmit(e: FormEvent) {
    e.preventDefault();
    if (!product) return;
    if (!token) {
      onRequireAuth();
      return;
    }

    setReviewError('');
    setReviewSubmitting(true);

    try {
      const res = await fetch(`${API_URL}/api/products/${product.id}/reviews`, {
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
        onLogout();
        onRequireAuth();
        throw new Error('Sua sessão expirou. Faça login novamente.');
      }

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Erro ao salvar avaliação.');
      }

      setNewComment('');
      await fetchReviews(product.id);
      await onRefreshProducts();
    } catch (err) {
      setReviewError(err instanceof Error ? err.message : 'Erro ao enviar avaliação.');
    } finally {
      setReviewSubmitting(false);
    }
  }

  if (!product) {
    return (
      <main className="mx-auto max-w-4xl p-6 text-center">
        <p className="text-slate-400">Produto não encontrado.</p>
        <Link to="/produtos" className="mt-4 inline-block text-cyan-400 underline">
          Voltar para o catálogo
        </Link>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-5xl space-y-8 p-6">
      <Link
        to="/produtos"
        className="inline-block text-sm text-cyan-400 hover:text-cyan-300"
      >
        ← Voltar para o catálogo
      </Link>

      {/* Navegue por categoria */}
      {categories.length > 0 && (
        <section>
          <h2 className="mb-3 text-lg font-semibold text-slate-200">
            Navegue por categoria
          </h2>
          <div className="flex flex-wrap gap-2">
            {categories.map((cat) => {
              const isCurrent = product.category === cat;
              return (
                <Link
                  key={cat}
                  to={`/produtos?categoria=${encodeURIComponent(cat)}`}
                  className={`rounded-full px-4 py-2 text-xs font-medium uppercase tracking-wide transition ${
                    isCurrent
                      ? 'border border-cyan-500 bg-cyan-600/20 text-cyan-300'
                      : 'border border-slate-700 bg-slate-900 text-slate-200 hover:border-cyan-500 hover:text-cyan-300'
                  }`}
                >
                  {cat.replace(/-/g, ' ')}
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {/* Bloco principal */}
      <div className="grid grid-cols-1 gap-8 rounded-2xl border border-slate-800 bg-slate-900 p-6 md:grid-cols-2">
        <div className="flex h-72 items-center justify-center overflow-hidden rounded-xl bg-white p-4">
          {product.imageUrl ? (
            <img
              src={product.imageUrl}
              alt={product.name}
              className="h-full w-full object-contain"
            />
          ) : (
            <span className="text-xs uppercase text-slate-500">Sem imagem</span>
          )}
        </div>

        <div className="flex flex-col justify-between space-y-4">
          <div>
            <span className="rounded bg-slate-800 px-2.5 py-1 text-xs font-medium uppercase tracking-wide text-cyan-300">
              {product.category}
            </span>
            <h1 className="mt-3 text-2xl font-bold text-white">{product.name}</h1>

            <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-slate-400">
              <StarRating rating={product.avgRating ?? 0} sizeClass="text-base" />
              <span className="font-medium text-slate-200">
                {(product.reviewCount ?? 0) > 0
                  ? (product.avgRating ?? 0).toFixed(1)
                  : '0.0'}
              </span>
              <span>
                ({product.reviewCount ?? 0}{' '}
                {(product.reviewCount ?? 0) === 1 ? 'avaliação' : 'avaliações'})
              </span>
              <span className="text-slate-600">•</span>
              <span>{product.soldCount ?? 0} vendidos</span>
            </div>

            <p className="mt-4 text-sm leading-relaxed text-slate-300">
              {product.description}
            </p>

            {/* Especificações técnicas */}
            {product.attributes && Object.keys(product.attributes).length > 0 && (
              <div className="mt-4 flex flex-wrap gap-2">
                {Object.entries(product.attributes).map(([key, value]) => (
                  <span
                    key={key}
                    className="rounded-lg border border-slate-700 bg-slate-950/60 px-2.5 py-1 text-xs text-slate-300"
                  >
                    <strong className="capitalize text-white">{key}:</strong> {String(value)}
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="border-t border-slate-800 pt-4">
            <p className="text-3xl font-bold text-emerald-400">
              R$ {product.price.toFixed(2).replace('.', ',')}
            </p>
            <p className="mt-1 text-xs text-slate-400">
              Estoque disponível: {product.stockQty} un. · Ou peça ao Assistente IA para
              adicionar e checar compatibilidade.
            </p>

            <div className="mt-4 flex flex-wrap items-center gap-3">
              <div className="flex items-center overflow-hidden rounded-lg border border-slate-700 bg-slate-950">
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  className="px-3 py-2 text-sm text-slate-300 hover:bg-slate-800"
                >
                  -
                </button>
                <span className="px-3 text-sm font-medium text-white">{qty}</span>
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.min(product.stockQty, q + 1))}
                  className="px-3 py-2 text-sm text-slate-300 hover:bg-slate-800"
                >
                  +
                </button>
              </div>

              <button
                type="button"
                disabled={product.stockQty === 0}
                onClick={() => onAddToCart(product.id, qty)}
                className="flex-1 rounded-lg bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-500 disabled:opacity-50"
              >
                {product.stockQty === 0 ? 'Sem estoque' : 'Adicionar ao carrinho'}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Avaliações */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-800 bg-slate-900 p-5">
          <h2 className="mb-3 text-base font-semibold text-white">Deixe sua avaliação</h2>
          {!user ? (
            <p className="text-sm text-slate-400">
              <button
                onClick={onRequireAuth}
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

              <div className="flex flex-wrap items-center gap-3">
                <input
                  type="range"
                  min={0.5}
                  max={5}
                  step={0.5}
                  value={newRating}
                  onChange={(e) => setNewRating(Number(e.target.value))}
                  className="w-40 accent-amber-400"
                />
                <StarRating rating={newRating} sizeClass="text-lg" />
                <span className="text-xs font-medium text-slate-300">
                  {newRating.toFixed(1)} de 5
                </span>
              </div>

              <textarea
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
                rows={3}
                placeholder="Conte o que achou do desempenho, acabamento ou custo-benefício..."
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white outline-none focus:border-cyan-500"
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

        <div className="space-y-3">
          <h2 className="text-base font-semibold text-white">
            Avaliações dos clientes ({reviews.length})
          </h2>
          {reviewsLoading ? (
            <p className="text-sm text-slate-400">Carregando avaliações...</p>
          ) : reviews.length === 0 ? (
            <p className="text-sm text-slate-500">
              Seja o primeiro a avaliar este produto.
            </p>
          ) : (
            reviews.map((rev) => (
              <div
                key={rev.id}
                className="rounded-xl border border-slate-800 bg-slate-900 p-4"
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-white">{rev.userName}</span>
                  <span className="text-xs text-slate-400">
                    {new Date(rev.createdAt).toLocaleDateString('pt-BR')}
                  </span>
                </div>
                <div className="mt-1 flex items-center gap-1.5 text-xs">
                  <StarRating rating={rev.rating} sizeClass="text-xs" />
                  <span className="text-slate-400">{Number(rev.rating).toFixed(1)}</span>
                </div>
                {rev.comment && (
                  <p className="mt-2 text-sm text-slate-300">{rev.comment}</p>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </main>
  );
}
