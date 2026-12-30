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
    <main className="mx-auto max-w-4xl p-6">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold text-white">Seu Carrinho</h1>
        <Link to="/produtos" className="text-sm text-brand-soft hover:text-brand-light">
          ← Continuar comprando
        </Link>
      </div>

      {createdOrder && (
        <div className="mb-6 rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-6">
          <h2 className="text-lg font-bold text-emerald-400">
            Pedido #{createdOrder.id} confirmado!
          </h2>
          <p className="mt-1 text-sm text-slate-200">
            Total pago:{' '}
            <strong className="text-white">
              R$ {createdOrder.totalAmount.toFixed(2).replace('.', ',')}
            </strong>
          </p>
          <p className="mt-1 text-sm text-slate-300">
            Entrega estimada em{' '}
            <strong className="text-white">
              {createdOrder.estimatedDeliveryDays} dias úteis
            </strong>{' '}
            (previsão:{' '}
            {new Date(`${createdOrder.estimatedDeliveryDate}T12:00:00`).toLocaleDateString(
              'pt-BR'
            )}
            ) para o CEP <strong className="text-white">{createdOrder.shippingCep}</strong>.
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Link
              to="/produtos"
              className="rounded-lg bg-brand px-4 py-2 text-sm font-medium text-white hover:bg-brand-hover"
            >
              Explorar mais produtos
            </Link>
            <Link
              to="/perfil"
              className="rounded-lg border border-slate-700 bg-slate-900 px-4 py-2 text-sm font-medium text-slate-200 hover:border-brand-soft hover:text-brand-light"
            >
              Ver meu perfil
            </Link>
          </div>
        </div>
      )}

      {!user ? (
        <div className="rounded-xl border border-slate-800 bg-slate-900 p-8 text-center">
          <p className="text-sm text-slate-400">
            <button
              onClick={onRequireAuth}
              className="text-brand-soft underline hover:text-brand-light"
            >
              Faça login
            </button>{' '}
            para ver e gerenciar seu carrinho.
          </p>
        </div>
      ) : cart.items.length === 0 ? (
        !createdOrder && (
          <div className="rounded-xl border border-slate-800 bg-slate-900 p-8 text-center text-sm text-slate-400">
            Seu carrinho está vazio.
          </div>
        )
      ) : (
        <div className="space-y-6">
          <ul className="space-y-3">
            {cart.items.map((item) => (
              <li
                key={item.productId}
                className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-800 bg-slate-900 px-5 py-4"
              >
                <div>
                  <Link
                    to={`/produto/${item.productId}`}
                    className="font-semibold text-white hover:text-brand-light"
                  >
                    {item.name}
                  </Link>
                  <p className="text-xs text-slate-400">
                    Unitário: R$ {item.price.toFixed(2).replace('.', ',')}
                  </p>
                </div>

                <div className="flex items-center gap-4">
                  <div className="flex items-center overflow-hidden rounded-lg border border-slate-700 bg-surface">
                    <button
                      type="button"
                      onClick={() => onUpdateQuantity(item.productId, item.quantity - 1)}
                      className="px-2.5 py-1 text-sm text-slate-300 hover:bg-slate-800"
                    >
                      -
                    </button>
                    <span className="px-3 text-sm font-medium text-white">
                      {item.quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => onUpdateQuantity(item.productId, item.quantity + 1)}
                      className="px-2.5 py-1 text-sm text-slate-300 hover:bg-slate-800"
                    >
                      +
                    </button>
                  </div>

                  <span className="w-28 text-right text-lg font-bold text-emerald-400">
                    R$ {item.subtotal.toFixed(2).replace('.', ',')}
                  </span>

                  <button
                    type="button"
                    onClick={() => onRemoveItem(item.productId)}
                    className="text-xs font-medium text-rose-400 hover:text-rose-300"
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
            className="space-y-4 rounded-xl border border-slate-800 bg-slate-900 p-5"
          >
            <div className="flex items-center justify-between border-b border-slate-800 pb-4 text-lg font-bold">
              <span>Total</span>
              <span className="text-emerald-400">
                R$ {cart.total.toFixed(2).replace('.', ',')}
              </span>
            </div>

            <h2 className="text-base font-semibold text-white">Dados de entrega</h2>

            {error && (
              <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-sm text-rose-300">
                {error}
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs text-slate-400">CEP *</label>
                <input
                  type="text"
                  required
                  value={shippingCep}
                  onChange={(e) => setShippingCep(formatCepInput(e.target.value))}
                  placeholder="00000-000"
                  className="w-full rounded-lg border border-slate-700 bg-surface px-3 py-2 text-sm text-white outline-none focus:border-brand-soft"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs text-slate-400">Cidade</label>
                <input
                  type="text"
                  value={shippingCity}
                  onChange={(e) => setShippingCity(e.target.value)}
                  placeholder="Ex: Mauá"
                  className="w-full rounded-lg border border-slate-700 bg-surface px-3 py-2 text-sm text-white outline-none focus:border-brand-soft"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs text-slate-400">UF</label>
                <input
                  type="text"
                  maxLength={2}
                  value={shippingState}
                  onChange={(e) => setShippingState(e.target.value.toUpperCase())}
                  placeholder="SP"
                  className="w-full rounded-lg border border-slate-700 bg-surface px-3 py-2 text-sm text-white outline-none focus:border-brand-soft"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs text-slate-400">
                Endereço (rua, número, complemento)
              </label>
              <input
                type="text"
                value={shippingAddress}
                onChange={(e) => setShippingAddress(e.target.value)}
                placeholder="Ex: Av. Paulista, 1000 - Apto 42"
                className="w-full rounded-lg border border-slate-700 bg-surface px-3 py-2 text-sm text-white outline-none focus:border-brand-soft"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-lg bg-brand py-3 text-sm font-bold text-white transition hover:bg-brand-hover disabled:opacity-50"
            >
              {submitting ? 'Finalizando pedido...' : 'Finalizar compra'}
            </button>
          </form>
        </div>
      )}
    </main>
  );
}
