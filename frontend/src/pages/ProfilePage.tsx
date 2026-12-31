import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { API_URL, type AuthUser } from '../types';

interface ProfilePageProps {
  token: string | null;
  user: AuthUser | null;
  onRequireAuth: () => void;
  onLogout: () => void;
  onUpdateUser: (updatedUser: AuthUser) => void;
}

interface OrderItem {
  productId: number;
  name: string;
  imageUrl?: string | null;
  quantity: number;
  unitPrice: number;
  subtotal: number;
}

interface Order {
  id: number;
  status: 'confirmed' | 'separating' | 'shipped' | 'delivered' | 'cancelled';
  totalAmount: number;
  shippingCep: string;
  shippingCity: string | null;
  shippingState: string | null;
  shippingAddress: string | null;
  estimatedDeliveryDays: number;
  estimatedDeliveryDate: string;
  createdAt: string;
  items: OrderItem[];
}

const ORDER_STATUS_META: Record<
  Order['status'],
  { label: string; className: string }
> = {
  confirmed: {
    label: 'Confirmado',
    className: 'border-brand-soft/40 bg-brand/20 text-brand-light',
  },
  separating: {
    label: 'Em separação',
    className: 'border-amber-500/40 bg-amber-500/10 text-amber-300',
  },
  shipped: {
    label: 'Enviado',
    className: 'border-sky-500/40 bg-sky-500/10 text-sky-300',
  },
  delivered: {
    label: 'Entregue',
    className: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300',
  },
  cancelled: {
    label: 'Cancelado',
    className: 'border-rose-500/40 bg-rose-500/10 text-rose-300',
  },
};

const INPUT_CLASS =
  'w-full rounded-xl border border-surface-border bg-surface px-4 py-3 text-sm text-white placeholder:text-brand-light/45 outline-none transition-colors focus:border-brand-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-soft disabled:opacity-60';

const FOCUS_RING_CLASS =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-soft';

function resizeImageToBase64(file: File, maxSize = 256): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Erro ao ler o arquivo.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Arquivo de imagem inválido.'));
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = maxSize;
        canvas.height = maxSize;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Não foi possível processar a imagem.'));
          return;
        }

        const scale = Math.max(maxSize / img.width, maxSize / img.height);
        const w = img.width * scale;
        const h = img.height * scale;
        const x = (maxSize - w) / 2;
        const y = (maxSize - h) / 2;

        ctx.drawImage(img, x, y, w, h);
        resolve(canvas.toDataURL('image/jpeg', 0.85));
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
}

function getInitials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

export function ProfilePage({
  token,
  user,
  onRequireAuth,
  onLogout,
  onUpdateUser,
}: ProfilePageProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [name, setName] = useState(user?.name ?? '');
  const [avatarUrl, setAvatarUrl] = useState(user?.avatarUrl ?? '');
  const [bio, setBio] = useState(user?.bio ?? '');
  const [showEditForm, setShowEditForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Histórico de pedidos
  const [orders, setOrders] = useState<Order[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [ordersError, setOrdersError] = useState('');

  useEffect(() => {
    if (!token) return;

    async function loadProfileAndOrders() {
      try {
        const res = await fetch(`${API_URL}/api/profile`, {
          headers: { Authorization: `Bearer ${token}` },
        });

        if (res.status === 401) {
          onLogout();
          onRequireAuth();
          return;
        }

        if (res.ok) {
          const data: AuthUser = await res.json();
          setName(data.name ?? '');
          setAvatarUrl(data.avatarUrl ?? '');
          setBio(data.bio ?? '');
          onUpdateUser(data);
        }
      } catch {
        setError('Não foi possível carregar os dados do perfil.');
      }

      setOrdersLoading(true);
      setOrdersError('');
      try {
        const ordersRes = await fetch(`${API_URL}/api/orders`, {
          headers: { Authorization: `Bearer ${token}` },
        });

        if (ordersRes.ok) {
          const data: Order[] = await ordersRes.json();
          setOrders(data);
        } else {
          setOrdersError('Não foi possível carregar o histórico de pedidos.');
        }
      } catch {
        setOrdersError('Erro de conexão ao carregar pedidos.');
      } finally {
        setOrdersLoading(false);
      }
    }

    loadProfileAndOrders();
  }, [token]);

  async function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setError('');
    setSuccess('');

    if (!file.type.startsWith('image/')) {
      setError('Selecione um arquivo de imagem válido (PNG, JPG, WEBP).');
      return;
    }

    try {
      const optimizedBase64 = await resizeImageToBase64(file, 256);
      setAvatarUrl(optimizedBase64);
      setShowEditForm(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao processar imagem.');
    } finally {
      e.target.value = '';
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!token) return;

    setError('');
    setSuccess('');
    setSaving(true);

    try {
      const res = await fetch(`${API_URL}/api/profile`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: name.trim(),
          avatarUrl: avatarUrl.trim(),
          bio: bio.trim(),
        }),
      });

      if (res.status === 401) {
        onLogout();
        onRequireAuth();
        throw new Error('Sua sessão expirou. Faça login novamente.');
      }

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Erro ao atualizar perfil.');
      }

      onUpdateUser(data);
      setSuccess('Perfil atualizado com sucesso!');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao salvar perfil.');
    } finally {
      setSaving(false);
    }
  }

  if (!user) {
    return (
      <main className="mx-auto max-w-4xl px-4 py-12 text-center sm:px-6">
        <div className="rounded-2xl border border-surface-border bg-surface-card p-10">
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
              <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
              <circle cx="12" cy="7" r="4" />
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
            para acessar e editar seu perfil.
          </p>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto flex w-full max-w-4xl flex-col gap-6 px-4 py-6 sm:px-6 sm:py-8">
      {/* Cabeçalho estilo Minha Conta */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-surface-border bg-surface-card p-6">
        <div className="flex items-center gap-4">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            className="hidden"
          />

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            title="Clique para trocar a foto"
            aria-label="Trocar foto de perfil"
            className={`shrink-0 cursor-pointer overflow-hidden rounded-full border-2 border-brand-soft/50 bg-surface-elevated p-0 transition-colors hover:border-brand-soft ${FOCUS_RING_CLASS}`}
            style={{ width: 64, height: 64, minWidth: 64, minHeight: 64 }}
          >
            {avatarUrl ? (
              <img
                src={avatarUrl}
                alt={user.name}
                style={{ width: 64, height: 64, objectFit: 'cover', display: 'block' }}
              />
            ) : (
              <span className="flex h-full w-full items-center justify-center text-lg font-bold text-brand-light">
                {getInitials(user.name) || (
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
                    <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
                    <circle cx="12" cy="7" r="4" />
                  </svg>
                )}
              </span>
            )}
          </button>

          <div className="flex flex-col gap-0.5 leading-tight">
            <h1 className="text-xl font-bold tracking-tight text-white">{user.name}</h1>
            <p className="text-sm text-brand-light/70">{user.email}</p>
            <div className="mt-1.5 flex items-center gap-3">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className={`cursor-pointer rounded text-xs font-medium text-brand-soft hover:text-brand-light hover:underline underline-offset-4 ${FOCUS_RING_CLASS}`}
              >
                Trocar foto
              </button>
              {avatarUrl && (
                <button
                  type="button"
                  onClick={() => {
                    setAvatarUrl('');
                    setShowEditForm(true);
                  }}
                  className={`cursor-pointer rounded text-xs font-medium text-rose-300 hover:text-rose-200 hover:underline underline-offset-4 ${FOCUS_RING_CLASS}`}
                >
                  Remover
                </button>
              )}
            </div>
          </div>
        </div>

        <Link
          to="/"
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
          Voltar para a loja
        </Link>
      </div>

      {/* Grade de cards de atalho */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <button
          type="button"
          onClick={() => setShowEditForm((prev) => !prev)}
          className={`flex cursor-pointer flex-col gap-3 rounded-2xl border p-5 text-left transition-colors ${FOCUS_RING_CLASS} ${
            showEditForm
              ? 'border-brand-soft bg-surface-elevated'
              : 'border-surface-border bg-surface-card hover:border-brand-soft/60 hover:bg-surface-elevated'
          }`}
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand/20 text-brand-soft">
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.75}
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-5 w-5"
            >
              <rect width="18" height="14" x="3" y="5" rx="2" />
              <circle cx="9" cy="11" r="2" />
              <path d="M15 9h2" />
              <path d="M15 13h2" />
              <path d="M6.5 16a2.5 2.5 0 0 1 5 0" />
            </svg>
          </span>
          <div>
            <h2 className="text-sm font-bold text-white">Informações do perfil</h2>
            <p className="mt-1 text-xs leading-relaxed text-brand-light/70">
              Edite seu nome, foto de exibição e informações da conta.
            </p>
          </div>
        </button>

        <Link
          to="/carrinho"
          className={`flex flex-col gap-3 rounded-2xl border border-surface-border bg-surface-card p-5 text-left transition-colors hover:border-brand-soft/60 hover:bg-surface-elevated ${FOCUS_RING_CLASS}`}
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand/20 text-brand-soft">
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.75}
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-5 w-5"
            >
              <circle cx="8" cy="21" r="1" />
              <circle cx="19" cy="21" r="1" />
              <path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12" />
            </svg>
          </span>
          <div>
            <h2 className="text-sm font-bold text-white">Seu carrinho</h2>
            <p className="mt-1 text-xs leading-relaxed text-brand-light/70">
              Veja os itens selecionados e o total da sua compra.
            </p>
          </div>
        </Link>

        <Link
          to="/produtos"
          className={`flex flex-col gap-3 rounded-2xl border border-surface-border bg-surface-card p-5 text-left transition-colors hover:border-brand-soft/60 hover:bg-surface-elevated ${FOCUS_RING_CLASS}`}
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand/20 text-brand-soft">
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.75}
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-5 w-5"
            >
              <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
            </svg>
          </span>
          <div>
            <h2 className="text-sm font-bold text-white">Catálogo e peças</h2>
            <p className="mt-1 text-xs leading-relaxed text-brand-light/70">
              Explore processadores, placas de vídeo e outros componentes.
            </p>
          </div>
        </Link>

        <button
          type="button"
          onClick={onLogout}
          className={`flex cursor-pointer flex-col gap-3 rounded-2xl border border-surface-border bg-surface-card p-5 text-left transition-colors hover:border-rose-500/45 hover:bg-surface-elevated ${FOCUS_RING_CLASS}`}
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-500/15 text-rose-300">
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.75}
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-5 w-5"
            >
              <rect width="18" height="11" x="3" y="11" rx="2" ry="2" />
              <path d="M7 11V7a5 5 0 0 1 10 0v4" />
            </svg>
          </span>
          <div>
            <h2 className="text-sm font-bold text-white">Segurança e sessão</h2>
            <p className="mt-1 text-xs leading-relaxed text-brand-light/70">
              Clique aqui para sair da sua conta com segurança.
            </p>
          </div>
        </button>
      </section>

      {/* Formulário de edição */}
      {showEditForm && (
        <form
          onSubmit={handleSubmit}
          className="flex flex-col gap-4 rounded-2xl border border-surface-border bg-surface-card p-6"
        >
          <div className="flex items-center justify-between border-b border-surface-border pb-3">
            <h2 className="text-base font-bold text-white">Editar informações</h2>
            <button
              type="button"
              onClick={() => setShowEditForm(false)}
              className={`cursor-pointer rounded-full px-3 py-1 text-xs font-medium text-brand-light/70 transition-colors hover:bg-surface-elevated hover:text-white ${FOCUS_RING_CLASS}`}
            >
              Fechar
            </button>
          </div>

          {error && (
            <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2.5 text-sm text-rose-200">
              {error}
            </div>
          )}
          {success && (
            <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-2.5 text-sm text-emerald-300">
              {success}
            </div>
          )}

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="profile-name"
              className="text-xs font-medium text-brand-light/75"
            >
              Nome
            </label>
            <input
              id="profile-name"
              type="text"
              required
              disabled={saving}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className={INPUT_CLASS}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="profile-bio"
              className="text-xs font-medium text-brand-light/75"
            >
              Sobre / Informações
            </label>
            <textarea
              id="profile-bio"
              rows={3}
              disabled={saving}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Ex: Entusiasta de hardware, jogando em 1440p..."
              className={`${INPUT_CLASS} resize-y`}
            />
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={saving}
              className={`cursor-pointer rounded-full bg-brand px-6 py-2.5 text-sm font-bold text-white transition-colors hover:bg-brand-hover disabled:cursor-not-allowed disabled:opacity-50 ${FOCUS_RING_CLASS}`}
            >
              {saving ? 'Salvando...' : 'Salvar alterações'}
            </button>
          </div>
        </form>
      )}

      {/* Histórico e rastreamento de pedidos */}
      <section className="flex flex-col gap-4 rounded-2xl border border-surface-border bg-surface-card p-6">
        <div className="flex items-center justify-between border-b border-surface-border pb-3">
          <h2 className="text-base font-bold text-white">Meus pedidos</h2>
          <span className="rounded-full border border-surface-border bg-surface-elevated px-3 py-1 text-xs font-medium tabular-nums text-brand-light/80">
            {orders.length} {orders.length === 1 ? 'pedido' : 'pedidos'}
          </span>
        </div>

        {ordersLoading ? (
          <p className="text-sm text-brand-light/70">Carregando seus pedidos...</p>
        ) : ordersError ? (
          <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2.5 text-sm text-rose-200">
            {ordersError}
          </div>
        ) : orders.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-surface-border bg-surface/60 p-8 text-center text-sm text-brand-light/70">
            Você ainda não realizou nenhuma compra.{' '}
            <Link
              to="/produtos"
              className={`rounded font-medium text-brand-soft underline underline-offset-4 hover:text-brand-light ${FOCUS_RING_CLASS}`}
            >
              Explorar catálogo
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {orders.map((order) => {
              const statusMeta =
                ORDER_STATUS_META[order.status] ?? ORDER_STATUS_META.confirmed;

              return (
                <article
                  key={order.id}
                  className="rounded-2xl border border-surface-border bg-surface/80 p-5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3 border-b border-surface-border pb-3.5">
                    <div>
                      <div className="flex flex-wrap items-center gap-2.5">
                        <h3 className="text-sm font-bold text-white">
                          Pedido #{order.id}
                        </h3>
                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${statusMeta.className}`}
                        >
                          {statusMeta.label}
                        </span>
                      </div>
                      <p className="mt-1.5 text-xs text-brand-light/65">
                        Realizado em{' '}
                        {new Date(order.createdAt).toLocaleDateString('pt-BR')} · CEP{' '}
                        {order.shippingCep}
                        {order.shippingCity
                          ? ` (${order.shippingCity}${
                              order.shippingState ? ` - ${order.shippingState}` : ''
                            })`
                          : ''}
                      </p>
                    </div>

                    <div className="text-right">
                      <p className="text-base font-bold tabular-nums text-price">
                        R$ {order.totalAmount.toFixed(2).replace('.', ',')}
                      </p>
                      <p className="text-xs text-brand-light/65">
                        Previsão:{' '}
                        {new Date(
                          `${order.estimatedDeliveryDate.slice(0, 10)}T12:00:00`
                        ).toLocaleDateString('pt-BR')}
                      </p>
                    </div>
                  </div>

                  <ul className="mt-3.5 space-y-2">
                    {order.items.map((item) => (
                      <li
                        key={`${order.id}-${item.productId}`}
                        className="flex items-center justify-between gap-3 text-sm"
                      >
                        <div className="min-w-0 truncate">
                          <Link
                            to={`/produto/${item.productId}`}
                            className={`rounded font-medium text-brand-light transition-colors hover:text-white ${FOCUS_RING_CLASS}`}
                          >
                            {item.quantity}x {item.name}
                          </Link>
                        </div>
                        <span className="shrink-0 text-xs tabular-nums text-brand-light/70">
                          R$ {item.subtotal.toFixed(2).replace('.', ',')}
                        </span>
                      </li>
                    ))}
                  </ul>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}
