import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { API_URL, type AuthUser, type CartItem } from '../types';

interface CartPageProps {
  user: AuthUser | null;
  token: string | null;
  cart: { items: CartItem[]; total: number };
  onRequireAuth: () => void;
  onUpdateQuantity: (productId: number, quantity: number) => Promise<void>;
  onRemoveItem: (productId: number) => Promise<void>;
  onOrderCreated: () => Promise<void>;
}

interface CreatedOrder {
  id: number;
  status: string;
  totalAmount: number;
  shippingCep: string;
  shippingCity: string | null;
  shippingState: string | null;
  shippingAddress: string | null;
  estimatedDeliveryDays: number;
  estimatedDeliveryDate: string;
}

const INPUT_CLASS =
  'w-full rounded-xl border border-surface-border bg-surface px-4 py-3 text-sm text-white placeholder:text-brand-light/45 outline-none transition-colors focus:border-brand-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-soft';

const FOCUS_RING_CLASS =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-soft';

export function CartPage({
  user,
  token,
  cart,
  onRequireAuth,
  onUpdateQuantity,
  onRemoveItem,
  onOrderCreated,
}: CartPageProps) {
  const [shippingCep, setShippingCep] = useState('');
  const [shippingCity, setShippingCity] = useState('');
  const [shippingState, setShippingState] = useState('');
  const [shippingAddress, setShippingAddress] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [createdOrder, setCreatedOrder] = useState<CreatedOrder | null>(null);

  function formatCepInput(value: string) {
    const digits = value.replace(/\D/g, '').slice(0, 8);
    if (digits.length > 5) {
      return `${digits.slice(0, 5)}-${digits.slice(5)}`;
    }
    return digits;
  }

  async function handleCheckout(e: FormEvent) {
    e.preventDefault();
    if (!token) {
      onRequireAuth();
      return;
    }

    const cepDigits = shippingCep.replace(/\D/g, '');
    if (cepDigits.length !== 8) {
      setError('Informe um CEP válido com 8 dígitos.');
      return;
    }

    setError('');
    setSubmitting(true);

    try {
      const res = await fetch(`${API_URL}/api/orders`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          shippingCep: cepDigits,
          shippingCity,
          shippingState,
          shippingAddress,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Não foi possível finalizar o pedido.');
      }

      setCreatedOrder(data.order);
      setShippingCep('');
      setShippingCity('');
      setShippingState('');
      setShippingAddress('');
      await onOrderCreated();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao conectar na API.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="mx-auto max-w-4xl px-4 py-6 sm:px-6 sm:py-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold tracking-tight text-white">Seu Carrinho</h1>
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
          Continuar comprando
        </Link>
      </div>

      {createdOrder && (
        <div className="mb-6 rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-6">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-300">
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-5 w-5"
              >
                <path d="M20 6 9 17l-5-5" />
              </svg>
            </div>
            <div>
              <h2 className="text-lg font-bold text-emerald-300">
                Pedido #{createdOrder.id} confirmado!
              </h2>
              <p className="mt-1 text-sm text-brand-light/90">
                Total pago:{' '}
                <strong className="tabular-nums text-white">
                  R$ {createdOrder.totalAmount.toFixed(2).replace('.', ',')}
                </strong>
              </p>
              <p className="mt-1 text-sm text-brand-light/75">
                Entrega estimada em{' '}
                <strong className="text-white">
                  {createdOrder.estimatedDeliveryDays} dias úteis
                </strong>{' '}
                (previsão:{' '}
                {new Date(
                  `${createdOrder.estimatedDeliveryDate}T12:00:00`
                ).toLocaleDateString('pt-BR')}
                ) para o CEP{' '}
                <strong className="text-white">{createdOrder.shippingCep}</strong>.
              </p>
              <div className="mt-4 flex flex-wrap gap-3">
                <Link
                  to="/produtos"
                  className={`rounded-full bg-brand px-5 py-2.5 text-sm font-bold text-white transition-colors hover:bg-brand-hover ${FOCUS_RING_CLASS}`}
                >
                  Explorar mais produtos
                </Link>
                <Link
                  to="/perfil"
                  className={`rounded-full border border-surface-border bg-surface-card px-5 py-2.5 text-sm font-medium text-brand-light transition-colors hover:border-brand-soft/60 hover:bg-surface-elevated hover:text-white ${FOCUS_RING_CLASS}`}
                >
                  Ver meu perfil
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}

      {!user ? (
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
              <circle cx="8" cy="21" r="1" />
              <circle cx="19" cy="21" r="1" />
              <path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12" />
            </svg>
          </div>
          <p className="text-sm text-brand-light/75">
            <button
              type="button"
              onClick={onRequireAuth}
              className={`cursor-pointer rounded font-medium text-brand-soft underline underline-offset-4 hover:text-brand-light ${FOCUS_RING_CLASS}`}
            >
              Faça login
            </button>{' '}
            para ver e gerenciar seu carrinho.
          </p>
        </div>
      ) : cart.items.length === 0 ? (
        !createdOrder && (
          <div className="rounded-2xl border border-dashed border-surface-border bg-surface-card/70 p-10 text-center">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-brand/15 text-brand-soft">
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
                <circle cx="8" cy="21" r="1" />
                <circle cx="19" cy="21" r="1" />
                <path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12" />
              </svg>
            </div>
            <p className="text-sm text-brand-light/75">Seu carrinho está vazio.</p>
            <Link
              to="/produtos"
              className={`mt-5 inline-flex items-center justify-center rounded-full bg-brand px-6 py-2.5 text-sm font-bold text-white transition-colors hover:bg-brand-hover ${FOCUS_RING_CLASS}`}
            >
              Explorar catálogo
            </Link>
          </div>
        )
      ) : (
        <div className="space-y-6">
          <ul className="space-y-3">
            {cart.items.map((item) => (
              <li
                key={item.productId}
                className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-surface-border bg-surface-card px-5 py-4 transition-colors hover:border-brand-soft/35"
              >
                <div className="min-w-0">
                  <Link
                    to={`/produto/${item.productId}`}
                    className={`rounded font-semibold text-white transition-colors hover:text-brand-light ${FOCUS_RING_CLASS}`}
                  >
                    {item.name}
                  </Link>
                  <p className="mt-0.5 text-xs tabular-nums text-brand-light/65">
                    Unitário: R$ {item.price.toFixed(2).replace('.', ',')}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-4">
                  <div className="flex items-center overflow-hidden rounded-full border border-surface-border bg-surface">
                    <button
                      type="button"
                      aria-label={`Diminuir quantidade de ${item.name}`}
                      onClick={() => onUpdateQuantity(item.productId, item.quantity - 1)}
                      className={`flex h-9 w-9 cursor-pointer items-center justify-center text-brand-light transition-colors hover:bg-surface-elevated hover:text-white ${FOCUS_RING_CLASS}`}
                    >
                      <svg
                        aria-hidden="true"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth={2}
                        strokeLinecap="round"
                        className="h-3.5 w-3.5"
                      >
                        <path d="M5 12h14" />
                      </svg>
                    </button>
                    <span className="min-w-8 text-center text-sm font-bold tabular-nums text-white">
                      {item.quantity}
                    </span>
                    <button
                      type="button"
                      aria-label={`Aumentar quantidade de ${item.name}`}
                      onClick={() => onUpdateQuantity(item.productId, item.quantity + 1)}
                      className={`flex h-9 w-9 cursor-pointer items-center justify-center text-brand-light transition-colors hover:bg-surface-elevated hover:text-white ${FOCUS_RING_CLASS}`}
                    >
                      <svg
                        aria-hidden="true"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth={2}
                        strokeLinecap="round"
                        className="h-3.5 w-3.5"
                      >
                        <path d="M5 12h14" />
                        <path d="M12 5v14" />
                      </svg>
                    </button>
                  </div>

                  <span className="w-28 text-right text-lg font-bold tabular-nums text-price">
                    R$ {item.subtotal.toFixed(2).replace('.', ',')}
                  </span>

                  <button
                    type="button"
                    onClick={() => onRemoveItem(item.productId)}
                    className={`cursor-pointer rounded-full px-3 py-1.5 text-xs font-medium text-rose-300 transition-colors hover:bg-rose-500/15 hover:text-rose-200 ${FOCUS_RING_CLASS}`}
                  >
                    Remover
                  </button>
                </div>
              </li>
            ))}
          </ul>

          {/* Resumo + Checkout */}
          <form
            onSubmit={handleCheckout}
            className="space-y-5 rounded-2xl border border-surface-border bg-surface-card p-6 shadow-lg shadow-black/20"
          >
            <div className="flex items-center justify-between border-b border-surface-border pb-4 text-lg font-bold text-white">
              <span>Total</span>
              <span className="text-2xl tabular-nums text-price">
                R$ {cart.total.toFixed(2).replace('.', ',')}
              </span>
            </div>

            <h2 className="text-base font-bold text-white">Dados de entrega</h2>

            {error && (
              <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2.5 text-sm text-rose-200">
                {error}
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label
                  htmlFor="shipping-cep"
                  className="mb-1.5 block text-xs font-medium text-brand-light/75"
                >
                  CEP *
                </label>
                <input
                  id="shipping-cep"
                  type="text"
                  required
                  value={shippingCep}
                  onChange={(e) => setShippingCep(formatCepInput(e.target.value))}
                  placeholder="00000-000"
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label
                  htmlFor="shipping-city"
                  className="mb-1.5 block text-xs font-medium text-brand-light/75"
                >
                  Cidade
                </label>
                <input
                  id="shipping-city"
                  type="text"
                  value={shippingCity}
                  onChange={(e) => setShippingCity(e.target.value)}
                  placeholder="Ex: Mauá"
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label
                  htmlFor="shipping-state"
                  className="mb-1.5 block text-xs font-medium text-brand-light/75"
                >
                  UF
                </label>
                <input
                  id="shipping-state"
                  type="text"
                  maxLength={2}
                  value={shippingState}
                  onChange={(e) => setShippingState(e.target.value.toUpperCase())}
                  placeholder="SP"
                  className={INPUT_CLASS}
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="shipping-address"
                className="mb-1.5 block text-xs font-medium text-brand-light/75"
              >
                Endereço (rua, número, complemento)
              </label>
              <input
                id="shipping-address"
                type="text"
                value={shippingAddress}
                onChange={(e) => setShippingAddress(e.target.value)}
                placeholder="Ex: Av. Paulista, 1000 - Apto 42"
                className={INPUT_CLASS}
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className={`w-full cursor-pointer rounded-full bg-brand py-3 text-sm font-bold text-white transition-colors hover:bg-brand-hover disabled:cursor-not-allowed disabled:opacity-50 ${FOCUS_RING_CLASS}`}
            >
              {submitting ? 'Finalizando pedido...' : 'Finalizar compra'}
            </button>
          </form>
        </div>
      )}
    </main>
  );
}
