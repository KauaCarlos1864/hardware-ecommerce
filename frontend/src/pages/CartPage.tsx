import { Link } from 'react-router-dom';
import { type AuthUser, type CartItem } from '../types';

interface CartPageProps {
  user: AuthUser | null;
  cart: { items: CartItem[]; total: number };
  onRequireAuth: () => void;
}

export function CartPage({ user, cart, onRequireAuth }: CartPageProps) {
  return (
    <main className="mx-auto max-w-4xl p-6">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold text-white">Seu Carrinho</h1>
        <Link to="/produtos" className="text-sm text-cyan-400 hover:text-cyan-300">
          ← Continuar comprando
        </Link>
      </div>

      {!user ? (
        <div className="rounded-xl border border-slate-800 bg-slate-900 p-8 text-center">
          <p className="text-sm text-slate-400">
            <button
              onClick={onRequireAuth}
              className="text-cyan-400 underline hover:text-cyan-300"
            >
              Faça login
            </button>{' '}
            para ver e gerenciar seu carrinho.
          </p>
        </div>
      ) : cart.items.length === 0 ? (
        <div className="rounded-xl border border-slate-800 bg-slate-900 p-8 text-center text-sm text-slate-400">
          Seu carrinho está vazio.
        </div>
      ) : (
        <div className="space-y-4">
          <ul className="space-y-3">
            {cart.items.map((item) => (
              <li
                key={item.productId}
                className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-900 px-5 py-4"
              >
                <div>
                  <Link
                    to={`/produto/${item.productId}`}
                    className="font-semibold text-white hover:text-cyan-400"
                  >
                    {item.name}
                  </Link>
                  <p className="text-xs text-slate-400">Quantidade: {item.quantity}</p>
                </div>
                <span className="text-lg font-bold text-emerald-400">
                  R$ {item.subtotal.toFixed(2).replace('.', ',')}
                </span>
              </li>
            ))}
          </ul>

          <div className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-900 px-5 py-4 text-lg font-bold">
            <span>Total</span>
            <span className="text-emerald-400">
              R$ {cart.total.toFixed(2).replace('.', ',')}
            </span>
          </div>
        </div>
      )}
    </main>
  );
}
