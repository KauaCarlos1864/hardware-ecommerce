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

const INPUT_CLASS =
  'w-full rounded-xl border border-surface-border bg-surface px-4 py-3 text-sm text-white placeholder:text-brand-light/45 outline-none transition-colors focus:border-brand-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-soft';

const FOCUS_RING_CLASS =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-soft';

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
      <main className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
        <div className="rounded-2xl border border-surface-border bg-surface-card p-10 text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-brand/20 text-brand-soft">
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.75}
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-6 w-6"
            >
              <circle cx="11" cy="11" r="8" />
              <path d="m21 21-4.3-4.3" />
            </svg>
          </div>
          <p className="text-sm text-brand-light/80">Produto não encontrado.</p>
          <Link
            to="/produtos"
            className={`mt-5 inline-flex items-center justify-center rounded-full bg-brand px-6 py-2.5 text-sm font-bold text-white transition-colors hover:bg-brand-hover ${FOCUS_RING_CLASS}`}
          >
            Voltar para o catálogo
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-5xl space-y-8 px-4 py-6 sm:px-6 sm:py-8">
      <Link
        to="/produtos"
        className={`inline-flex items-center gap-1.5 rounded-full text-sm font-medium text-brand-soft transition-colors hover:text-brand-light ${FOCUS_RING_CLASS}`}
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.75}
          strokeLinecap="round"
          strokeLinejoin="round"
          className="h-4 w-4"
        >
          <path d="m15 18-6-6 6-6" />
        </svg>
        Voltar para o catálogo
      </Link>

      {/* Navegue por categoria */}
      {categories.length > 0 && (
        <section>
          <h2 className="mb-3 text-base font-bold text-white">
            Navegue por categoria
          </h2>
          <div className="flex flex-wrap gap-2">
            {categories.map((cat) => {
              const isCurrent = product.category === cat;
              return (
                <Link
                  key={cat}
                  to={`/produtos?categoria=${encodeURIComponent(cat)}`}
                  className={`rounded-full border px-4 py-2 text-xs font-medium uppercase tracking-wide transition-colors ${FOCUS_RING_CLASS} ${
                    isCurrent
                      ? 'border-brand-soft bg-brand/25 text-brand-light'
                      : 'border-surface-border bg-surface-card text-brand-light/80 hover:border-brand-soft/60 hover:bg-surface-elevated hover:text-white'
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
      <div className="grid grid-cols-1 gap-8 rounded-2xl border border-surface-border bg-surface-card p-6 shadow-lg shadow-black/20 md:grid-cols-2 md:p-8">
        <div className="flex h-72 items-center justify-center overflow-hidden rounded-2xl bg-white p-5 sm:h-80">
          {product.imageUrl ? (
            <img
              src={product.imageUrl}
              alt={product.name}
              className="h-full w-full object-contain"
            />
          ) : (
            <span className="text-xs font-medium uppercase tracking-widest text-brand-dark/60">
              Sem imagem
            </span>
          )}
        </div>

        <div className="flex flex-col justify-between space-y-5">
          <div>
            <span className="inline-block rounded-full border border-brand-soft/30 bg-brand/20 px-3 py-1 text-xs font-medium uppercase tracking-wide text-brand-light">
              {product.category}
            </span>
            <h1 className="mt-3 text-2xl font-bold tracking-tight text-white sm:text-3xl">
              {product.name}
            </h1>

            <div className="mt-2.5 flex flex-wrap items-center gap-2 text-sm text-brand-light/70">
              <StarRating rating={product.avgRating ?? 0} sizeClass="text-base" />
              <span className="font-medium tabular-nums text-white">
                {(product.reviewCount ?? 0) > 0
                  ? (product.avgRating ?? 0).toFixed(1)
                  : '0.0'}
              </span>
              <span>
                ({product.reviewCount ?? 0}{' '}
                {(product.reviewCount ?? 0) === 1 ? 'avaliação' : 'avaliações'})
              </span>
              <span className="text-brand-light/30" aria-hidden="true">
                •
              </span>
              <span>{product.soldCount ?? 0} vendidos</span>
            </div>

            <p className="mt-4 text-sm leading-relaxed text-brand-light/80">
              {product.description}
            </p>

            {/* Especificações técnicas */}
            {product.attributes && Object.keys(product.attributes).length > 0 && (
              <div className="mt-4 flex flex-wrap gap-2">
                {Object.entries(product.attributes).map(([key, value]) => (
                  <span
                    key={key}
                    className="rounded-xl border border-surface-border bg-surface px-3 py-1.5 text-xs text-brand-light/80"
                  >
                    <strong className="capitalize text-white">{key}:</strong>{' '}
                    {String(value)}
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="border-t border-surface-border pt-5">
            <p className="text-3xl font-bold tracking-tight tabular-nums text-price">
              R$ {product.price.toFixed(2).replace('.', ',')}
            </p>
            <p className="mt-1.5 text-xs leading-relaxed text-brand-light/65">
              Estoque disponível: {product.stockQty} un. · Ou peça ao Assistente IA para
              adicionar e checar compatibilidade.
            </p>

            <div className="mt-5 flex flex-wrap items-center gap-3">
              <div className="flex items-center overflow-hidden rounded-full border border-surface-border bg-surface">
                <button
                  type="button"
                  aria-label="Diminuir quantidade"
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  className={`flex h-10 w-10 cursor-pointer items-center justify-center text-brand-light transition-colors hover:bg-surface-elevated hover:text-white ${FOCUS_RING_CLASS}`}
                >
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={2}
                    strokeLinecap="round"
                    className="h-4 w-4"
                  >
                    <path d="M5 12h14" />
                  </svg>
                </button>
                <span className="min-w-8 text-center text-sm font-bold tabular-nums text-white">
                  {qty}
                </span>
                <button
                  type="button"
                  aria-label="Aumentar quantidade"
                  onClick={() => setQty((q) => Math.min(product.stockQty, q + 1))}
                  className={`flex h-10 w-10 cursor-pointer items-center justify-center text-brand-light transition-colors hover:bg-surface-elevated hover:text-white ${FOCUS_RING_CLASS}`}
                >
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={2}
                    strokeLinecap="round"
                    className="h-4 w-4"
                  >
                    <path d="M5 12h14" />
                    <path d="M12 5v14" />
                  </svg>
                </button>
              </div>

              <button
                type="button"
                disabled={product.stockQty === 0}
                onClick={() => onAddToCart(product.id, qty)}
                className={`flex-1 cursor-pointer rounded-full bg-brand px-6 py-3 text-sm font-bold text-white transition-colors hover:bg-brand-hover disabled:cursor-not-allowed disabled:opacity-50 ${FOCUS_RING_CLASS}`}
              >
                {product.stockQty === 0 ? 'Sem estoque' : 'Adicionar ao carrinho'}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Avaliações */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="h-fit rounded-2xl border border-surface-border bg-surface-card p-6">
          <h2 className="mb-4 text-base font-bold text-white">Deixe sua avaliação</h2>
          {!user ? (
            <p className="text-sm text-brand-light/75">
              <button
                type="button"
                onClick={onRequireAuth}
                className={`cursor-pointer rounded font-medium text-brand-soft underline underline-offset-4 hover:text-brand-light ${FOCUS_RING_CLASS}`}
              >
                Faça login
              </button>{' '}
              para avaliar este produto.
            </p>
          ) : (
            <form onSubmit={handleReviewSubmit} className="space-y-4">
              {reviewError && (
                <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-200">
                  {reviewError}
                </div>
              )}

              <div className="flex flex-wrap items-center gap-3">
                <label htmlFor="review-rating" className="sr-only">
                  Nota de 0.5 a 5
                </label>
                <input
                  id="review-rating"
                  type="range"
                  min={0.5}
                  max={5}
                  step={0.5}
                  value={newRating}
                  onChange={(e) => setNewRating(Number(e.target.value))}
                  className="w-40 cursor-pointer accent-accent"
                />
                <StarRating rating={newRating} sizeClass="text-lg" />
                <span className="text-xs font-medium tabular-nums text-brand-light/80">
                  {newRating.toFixed(1)} de 5
                </span>
              </div>

              <div>
                <label htmlFor="review-comment" className="sr-only">
                  Comentário da avaliação
                </label>
                <textarea
                  id="review-comment"
                  value={newComment}
                  onChange={(e) => setNewComment(e.target.value)}
                  rows={3}
                  placeholder="Conte o que achou do desempenho, acabamento ou custo-benefício..."
                  className={`${INPUT_CLASS} resize-y`}
                />
              </div>

              <button
                type="submit"
                disabled={reviewSubmitting}
                className={`cursor-pointer rounded-full bg-brand px-6 py-2.5 text-sm font-bold text-white transition-colors hover:bg-brand-hover disabled:cursor-not-allowed disabled:opacity-50 ${FOCUS_RING_CLASS}`}
              >
                {reviewSubmitting ? 'Salvando...' : 'Publicar avaliação'}
              </button>
            </form>
          )}
        </div>

        <div className="space-y-3">
          <h2 className="text-base font-bold text-white">
            Avaliações dos clientes ({reviews.length})
          </h2>
          {reviewsLoading ? (
            <div className="rounded-2xl border border-surface-border bg-surface-card p-5 text-sm text-brand-light/70">
              Carregando avaliações...
            </div>
          ) : reviews.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-surface-border bg-surface-card/60 p-6 text-center text-sm text-brand-light/65">
              Seja o primeiro a avaliar este produto.
            </div>
          ) : (
            reviews.map((rev) => (
              <article
                key={rev.id}
                className="rounded-2xl border border-surface-border bg-surface-card p-5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold text-white">{rev.userName}</span>
                  <span className="text-xs text-brand-light/60">
                    {new Date(rev.createdAt).toLocaleDateString('pt-BR')}
                  </span>
                </div>
                <div className="mt-1.5 flex items-center gap-1.5 text-xs">
                  <StarRating rating={rev.rating} sizeClass="text-xs" />
                  <span className="tabular-nums text-brand-light/70">
                    {Number(rev.rating).toFixed(1)}
                  </span>
                </div>
                {rev.comment && (
                  <p className="mt-2.5 text-sm leading-relaxed text-brand-light/85">
                    {rev.comment}
                  </p>
                )}
              </article>
            ))
          )}
        </div>
      </div>
    </main>
  );
}
