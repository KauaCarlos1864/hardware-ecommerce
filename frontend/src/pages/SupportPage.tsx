import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';

interface SupportPageProps {
  onOpenChat: () => void;
}

const FAQS = [
  {
    q: 'Como funciona a estimativa de entrega?',
    a: 'O prazo é calculado automaticamente pelo seu CEP no checkout, considerando a região de destino. Você pode acompanhar o pedido na página de Perfil.',
  },
  {
    q: 'Como sei se as peças são compatíveis entre si?',
    a: 'Você pode usar o nosso Assistente Personal Shopper IA para verificar socket, padrão DDR, fonte recomendada e compatibilidade antes de finalizar a compra.',
  },
  {
    q: 'Posso alterar ou cancelar um pedido após a confirmação?',
    a: 'Entre em contato pelo formulário abaixo informando o número do pedido o quanto antes para verificarmos a disponibilidade de alteração.',
  },
  {
    q: 'Qual é o prazo de garantia e devolução?',
    a: 'Produtos novos contam com garantia de fábrica e prazo legal de arrependimento de 7 dias corridos após o recebimento.',
  },
];

export function SupportPage({ onOpenChat }: SupportPageProps) {
  const [query, setQuery] = useState('');
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [orderId, setOrderId] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const filteredFaqs = FAQS.filter(
    (item) =>
      item.q.toLowerCase().includes(query.toLowerCase()) ||
      item.a.toLowerCase().includes(query.toLowerCase())
  );

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitted(true);
    setName('');
    setEmail('');
    setOrderId('');
    setSubject('');
    setMessage('');
  }

  return (
    <main className="mx-auto max-w-5xl space-y-10 px-6 py-10">
      <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-8">
        <span className="inline-block rounded-full border border-brand-soft/30 bg-brand/20 px-3 py-1 text-xs font-medium text-brand-light">
          Central de Atendimento
        </span>
        <h1 className="mt-3 text-3xl font-bold tracking-tight text-white">
          Como podemos ajudar?
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-400">
          Busque respostas rápidas no FAQ, envie um chamado para nossa equipe ou fale com o
          Assistente IA em tempo real.
        </p>

        <div className="mt-6 flex flex-wrap gap-3">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar dúvidas (ex: entrega, garantia, compatibilidade...)"
            className="min-w-64 flex-1 rounded-lg border border-slate-700 bg-surface px-4 py-2.5 text-sm text-white outline-none focus:border-brand-soft"
          />
          <button
            type="button"
            onClick={onOpenChat}
            className="rounded-lg bg-brand px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-hover"
          >
            Falar com Assistente IA
          </button>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
        {/* FAQ */}
        <section className="space-y-4">
          <h2 className="text-xl font-semibold text-white">Perguntas Frequentes</h2>
          <div className="space-y-3">
            {filteredFaqs.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div
                  key={item.q}
                  className="overflow-hidden rounded-xl border border-slate-800 bg-slate-900/60"
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="flex w-full items-center justify-between px-4 py-3.5 text-left text-sm font-medium text-slate-100 hover:bg-slate-800/60"
                  >
                    <span>{item.q}</span>
                    <span className="ml-2 text-brand-soft">{isOpen ? '−' : '+'}</span>
                  </button>
                  {isOpen && (
                    <div className="border-t border-slate-800 px-4 py-3 text-sm leading-relaxed text-slate-400">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
            {filteredFaqs.length === 0 && (
              <p className="text-sm text-slate-500">Nenhuma dúvida encontrada para essa busca.</p>
            )}
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-900/40 p-4 text-sm text-slate-400">
            Quer ver o status de uma compra? Acesse{' '}
            <Link to="/perfil" className="text-brand-soft underline hover:text-brand-light">
              Meu Perfil
            </Link>
            .
          </div>
        </section>

        {/* Formulário de Contato */}
        <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6">
          <h2 className="text-xl font-semibold text-white">Abrir um chamado</h2>
          <p className="mt-1 text-sm text-slate-400">
            Retornaremos pelo e-mail informado assim que possível.
          </p>

          {submitted && (
            <div className="mt-4 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300">
              Chamado registrado com sucesso! Em breve nossa equipe entrará em contato.
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs text-slate-400">Nome *</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-surface px-3 py-2 text-sm text-white outline-none focus:border-brand-soft"
                  placeholder="Seu nome"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-slate-400">E-mail *</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-surface px-3 py-2 text-sm text-white outline-none focus:border-brand-soft"
                  placeholder="voce@exemplo.com"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs text-slate-400">
                  Nº do pedido (opcional)
                </label>
                <input
                  type="text"
                  value={orderId}
                  onChange={(e) => setOrderId(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-surface px-3 py-2 text-sm text-white outline-none focus:border-brand-soft"
                  placeholder="Ex: #1"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-slate-400">Assunto *</label>
                <input
                  type="text"
                  required
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-surface px-3 py-2 text-sm text-white outline-none focus:border-brand-soft"
                  placeholder="Ex: Dúvida sobre entrega"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs text-slate-400">Mensagem *</label>
              <textarea
                required
                rows={4}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-surface px-3 py-2 text-sm text-white outline-none focus:border-brand-soft"
                placeholder="Descreva sua dúvida ou problema..."
              />
            </div>

            <button
              type="submit"
              className="w-full rounded-lg bg-brand py-2.5 text-sm font-semibold text-white transition hover:bg-brand-hover"
            >
              Enviar chamado
            </button>
          </form>
        </section>
      </div>
    </main>
  );
}
