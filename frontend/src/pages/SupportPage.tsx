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
    <main className="mx-auto max-w-5xl space-y-12 px-4 py-10 sm:px-6">
      <section className="rounded-2xl border border-surface-border bg-linear-to-br from-surface-card to-brand-dark/50 p-6 sm:p-10">
        <span className="inline-block rounded-full border border-brand-soft/30 bg-brand/30 px-4 py-1.5 text-xs font-medium text-brand-light">
          Central de Atendimento
        </span>
        <h1 className="mt-4 text-3xl font-black tracking-tight text-white sm:text-4xl">
          Como podemos ajudar?
        </h1>
        <p className="mt-3 max-w-2xl text-base leading-7 text-brand-light/80">
          Busque respostas rápidas no FAQ, envie um chamado para nossa equipe ou fale com o
          Assistente IA em tempo real.
        </p>

        <div className="mt-8 flex flex-wrap gap-3">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar dúvidas (ex: entrega, garantia, compatibilidade...)"
            className="min-w-0 basis-64 grow rounded-full border border-surface-border bg-surface px-4 py-3 text-sm text-white placeholder:text-brand-light/50 transition-colors focus:border-brand-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-soft"
          />
          <button
            type="button"
            onClick={onOpenChat}
            className="rounded-full bg-brand px-6 py-3 text-sm font-bold text-white transition-colors hover:bg-brand-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-soft"
          >
            Falar com Assistente IA
          </button>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
        {/* FAQ */}
        <section className="space-y-5">
          <h2 className="text-2xl font-bold tracking-tight text-white">Perguntas Frequentes</h2>
          <div className="space-y-3">
            {filteredFaqs.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div
                  key={item.q}
                  className="overflow-hidden rounded-2xl border border-surface-border bg-surface-card"
                >
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left text-sm font-medium text-white transition-colors hover:bg-surface-elevated focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand-soft"
                  >
                    <span>{item.q}</span>
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand/30 text-lg text-brand-light" aria-hidden="true">{isOpen ? '−' : '+'}</span>
                  </button>
                  {isOpen && (
                    <div className="border-t border-surface-border px-5 py-4 text-sm leading-7 text-brand-light/80">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
            {filteredFaqs.length === 0 && (
              <p className="text-sm text-brand-light/70">Nenhuma dúvida encontrada para essa busca.</p>
            )}
          </div>

          <div className="rounded-2xl border border-surface-border bg-surface-elevated p-5 text-sm text-brand-light/80">
            Quer ver o status de uma compra? Acesse{' '}
            <Link to="/perfil" className="rounded font-bold text-brand-soft underline underline-offset-4 hover:text-brand-light focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-soft">
              Meu Perfil
            </Link>
            .
          </div>
        </section>

        {/* Formulário de Contato */}
        <section className="rounded-2xl border border-surface-border bg-surface-card p-6 sm:p-8">
          <h2 className="text-2xl font-bold tracking-tight text-white">Abrir um chamado</h2>
          <p className="mt-2 text-sm text-brand-light/70">
            Retornaremos pelo e-mail informado assim que possível.
          </p>

          {submitted && (
            <div className="mt-4 rounded-xl border border-price/40 bg-price/10 px-4 py-3 text-sm text-price">
              Chamado registrado com sucesso! Em breve nossa equipe entrará em contato.
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-brand-light">Nome *</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full rounded-xl border border-surface-border bg-surface px-4 py-3 text-sm text-white placeholder:text-brand-light/50 transition-colors focus:border-brand-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-soft"
                  placeholder="Seu nome"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-brand-light">E-mail *</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-xl border border-surface-border bg-surface px-4 py-3 text-sm text-white placeholder:text-brand-light/50 transition-colors focus:border-brand-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-soft"
                  placeholder="voce@exemplo.com"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-brand-light">
                  Nº do pedido (opcional)
                </label>
                <input
                  type="text"
                  value={orderId}
                  onChange={(e) => setOrderId(e.target.value)}
                  className="w-full rounded-xl border border-surface-border bg-surface px-4 py-3 text-sm text-white placeholder:text-brand-light/50 transition-colors focus:border-brand-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-soft"
                  placeholder="Ex: #1"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-brand-light">Assunto *</label>
                <input
                  type="text"
                  required
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="w-full rounded-xl border border-surface-border bg-surface px-4 py-3 text-sm text-white placeholder:text-brand-light/50 transition-colors focus:border-brand-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-soft"
                  placeholder="Ex: Dúvida sobre entrega"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-brand-light">Mensagem *</label>
              <textarea
                required
                rows={4}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="w-full rounded-xl border border-surface-border bg-surface px-4 py-3 text-sm text-white placeholder:text-brand-light/50 transition-colors focus:border-brand-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-soft"
                placeholder="Descreva sua dúvida ou problema..."
              />
            </div>

            <button
              type="submit"
              className="w-full rounded-full bg-brand px-6 py-3 text-sm font-bold text-white transition-colors hover:bg-brand-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-soft"
            >
              Enviar chamado
            </button>
          </form>
        </section>
      </div>
    </main>
  );
}
