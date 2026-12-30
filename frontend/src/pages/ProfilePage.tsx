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

  useEffect(() => {
    if (!token) return;

    async function loadProfile() {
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
    }

    loadProfile();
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
      <main className="mx-auto max-w-4xl px-6 py-12 text-center">
        <div className="rounded-2xl border border-slate-800 bg-slate-900 p-8">
          <p className="text-sm text-slate-400">
            <button
              type="button"
              onClick={onRequireAuth}
              className="cursor-pointer text-cyan-400 underline hover:text-cyan-300"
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
    <main className="mx-auto flex w-full max-w-4xl flex-col gap-6 px-6 py-8">
      {/* Cabeçalho estilo Minha Conta */}
      <div className="flex flex-wrap items-center justify-between gap-4">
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
            className="shrink-0 cursor-pointer overflow-hidden rounded-full border-2 border-slate-700 bg-slate-800 p-0 transition hover:border-cyan-500"
            style={{ width: 64, height: 64, minWidth: 64, minHeight: 64 }}
          >
            {avatarUrl ? (
              <img
                src={avatarUrl}
                alt={user.name}
                style={{ width: 64, height: 64, objectFit: 'cover', display: 'block' }}
              />
            ) : (
              <span className="flex h-full w-full items-center justify-center text-lg font-bold text-slate-200">
                {getInitials(user.name) || '👤'}
              </span>
            )}
          </button>

          <div className="flex flex-col gap-0.5 leading-tight">
            <h1 className="text-xl font-bold text-white">{user.name}</h1>
            <p className="text-sm text-slate-400">{user.email}</p>
            <div className="mt-1 flex items-center gap-3">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="cursor-pointer text-xs font-medium text-cyan-400 hover:underline"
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
                  className="cursor-pointer text-xs font-medium text-rose-400 hover:underline"
                >
                  Remover
                </button>
              )}
            </div>
          </div>
        </div>

        <Link
          to="/"
          className="text-sm font-medium text-cyan-400 transition hover:text-cyan-300"
        >
          ← Voltar para a loja
        </Link>
      </div>

      {/* Grade de cards simples (estilo Mercado Livre) */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <button
          type="button"
          onClick={() => setShowEditForm((prev) => !prev)}
          className={`flex cursor-pointer flex-col gap-2 rounded-xl border p-5 text-left transition ${
            showEditForm
              ? 'border-cyan-500 bg-slate-900'
              : 'border-slate-800 bg-slate-900/80 hover:border-slate-700 hover:bg-slate-900'
          }`}
        >
          <span className="text-xl">🪪</span>
          <h2 className="text-sm font-semibold text-white">Informações do perfil</h2>
          <p className="text-xs text-slate-400">
            Edite seu nome, foto de exibição e informações da conta.
          </p>
        </button>

        <Link
          to="/carrinho"
          className="flex flex-col gap-2 rounded-xl border border-slate-800 bg-slate-900/80 p-5 text-left transition hover:border-slate-700 hover:bg-slate-900"
        >
          <span className="text-xl">🛒</span>
          <h2 className="text-sm font-semibold text-white">Seu carrinho</h2>
          <p className="text-xs text-slate-400">
            Veja os itens selecionados e o total da sua compra.
          </p>
        </Link>

        <Link
          to="/produtos"
          className="flex flex-col gap-2 rounded-xl border border-slate-800 bg-slate-900/80 p-5 text-left transition hover:border-slate-700 hover:bg-slate-900"
        >
          <span className="text-xl">♡</span>
          <h2 className="text-sm font-semibold text-white">Catálogo e peças</h2>
          <p className="text-xs text-slate-400">
            Explore processadores, placas de vídeo e outros componentes.
          </p>
        </Link>

        <button
          type="button"
          onClick={onLogout}
          className="flex cursor-pointer flex-col gap-2 rounded-xl border border-slate-800 bg-slate-900/80 p-5 text-left transition hover:border-rose-500/40 hover:bg-slate-900"
        >
          <span className="text-xl">🔒</span>
          <h2 className="text-sm font-semibold text-white">Segurança e sessão</h2>
          <p className="text-xs text-slate-400">
            Clique aqui para sair da sua conta com segurança.
          </p>
        </button>
      </section>

      {/* Formulário de edição */}
      {showEditForm && (
        <form
          onSubmit={handleSubmit}
          className="flex flex-col gap-4 rounded-xl border border-slate-800 bg-slate-900 p-6"
        >
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <h2 className="text-base font-semibold text-white">Editar informações</h2>
            <button
              type="button"
              onClick={() => setShowEditForm(false)}
              className="cursor-pointer text-xs text-slate-400 hover:text-white"
            >
              Fechar
            </button>
          </div>

          {error && (
            <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-4 py-2.5 text-sm text-rose-300">
              {error}
            </div>
          )}
          {success && (
            <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-4 py-2.5 text-sm text-emerald-300">
              {success}
            </div>
          )}

          <div className="flex flex-col gap-1.5">
            <label htmlFor="profile-name" className="text-xs font-medium text-slate-400">
              Nome
            </label>
            <input
              id="profile-name"
              type="text"
              required
              disabled={saving}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-cyan-500 disabled:opacity-60"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="profile-bio" className="text-xs font-medium text-slate-400">
              Sobre / Informações
            </label>
            <textarea
              id="profile-bio"
              rows={3}
              disabled={saving}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Ex: Entusiasta de hardware, jogando em 1440p..."
              className="w-full resize-y rounded-lg border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 outline-none focus:border-cyan-500 disabled:opacity-60"
            />
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={saving}
              className="cursor-pointer rounded-lg bg-cyan-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-cyan-500 disabled:opacity-50"
            >
              {saving ? 'Salvando...' : 'Salvar alterações'}
            </button>
          </div>
        </form>
      )}
    </main>
  );
}
