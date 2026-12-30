# HardwareStore — E-commerce Full-Stack com Personal Shopper IA

Aplicação web full-stack de e-commerce de hardware com catálogo completo, autenticação JWT, carrinho persistente e um **Agente Personal Shopper com IA (Gemini)** capaz de consultar o estoque em tempo real, verificar compatibilidade de peças (socket/DDR) e adicionar itens diretamente ao carrinho via *function calling*.

- **Frontend (Produção):** [https://hardware-ecommerce-chi.vercel.app](https://hardware-ecommerce-chi.vercel.app)
- **Backend API (Produção):** [https://hardware-ecommerce-n3m8.onrender.com](https://hardware-ecommerce-n3m8.onrender.com)

> **Nota sobre cold start:** A API está hospedada no plano gratuito do Render, portanto a primeira requisição após um período de inatividade pode levar cerca de 30–50 segundos para responder.

---

## Funcionalidades

- **Catálogo de Produtos:** Listagem de produtos por categoria, promoções, custo-benefício, destaques e busca.
- **Autenticação e Perfil:** Cadastro e login de usuários com senha criptografada (`bcryptjs`) e sessão via `JWT`.
- **Carrinho de Compras:** Adição, atualização de quantidade e remoção de itens com persistência no banco de dados.
- **Agente Personal Shopper (Gemini AI):**
  - Consulta produtos, preços e estoque real (`search_products`).
  - Valida compatibilidade técnica de processadores, placas-mãe e memórias RAM (`check_compatibility`).
  - Adiciona ou altera itens no carrinho do usuário logado (`manage_cart`).
  - Histórico de conversas persistido no PostgreSQL.

---

## Tecnologias Utilizadas

### Frontend
- React + TypeScript + Vite
- Deploy: **Vercel**

### Backend
- Node.js + Express + TypeScript
- PostgreSQL (`pg`)
- Autenticação: `jsonwebtoken` + `bcryptjs`
- IA: Google GenAI SDK (`gemini-3.5-flash-lite`) com *fallback* e *function calling*
- Deploy: **Render**

### Banco de Dados
- **PostgreSQL** hospedado no **Neon**

---

## Estrutura do Projeto

```text
hardware-ecommerce/
├── backend/
│   ├── src/
│   │   ├── middlewares/
│   │   │   └── auth.middleware.ts
│   │   ├── services/
│   │   │   ├── agent.service.ts
│   │   │   └── ecommerce.services.ts
│   │   ├── db.ts
│   │   └── server.ts
│   ├── package.json
│   └── tsconfig.json
├── database/
│   └── init.sql
└── frontend/
    ├── public/
    ├── src/
    │   ├── components/
    │   ├── pages/
    │   └── types.ts
    └── package.json
