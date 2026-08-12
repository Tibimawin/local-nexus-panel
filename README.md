# Local Listings Hub

Cria um Painel Administrativo Web completo, moderno e responsivo em React com Tailwind CSS e Lucide Icons para gerenciar a plataforma "Classificados Locais".

O painel deve se conectar ao Firebase (Authentication e Firestore) usando a mesma estrutura de coleções do banco de dados do aplicativo mobile existente.

### 🔑 Configuração de Autenticação Admin:

- Tela de Login exclusiva para Administradores (usando Firebase Auth com E-mail e Senha).

- Apenas usuários com `role: "admin"` na coleção `users` podem acessar o painel. Se não for admin, exibe um alerta de acesso negado.

---

### 📊 Módulos e Páginas do Painel Admin:

#### 1. Dashboard (Visão Geral)

- **KPI Cards de Métricas Principais:**

  - Total de Usuários Cadastrados

  - Total de Anunciantes

  - Anúncios Ativos vs. Anúncios Aguardando Aprovação

  - Receita Estimada do Mês (soma da coleção `payments`)

  - Solicitações de Verificação Pendentes (com alerta em destaque)

- **Gráficos (usando Recharts):**

  - Gráfico de linha: Anúncios publicados nos últimos 30 dias.

  - Gráfico de rosca: Distribuição de anúncios por Categoria.

- **Tabela de Atividades Recentes:** últimos anúncios criados e novos usuários.

#### 2. Gestão de Anúncios (`ads`)

- Tabela com filtros avançados: Busca por título, filtro por Categoria, Estado (UF) e Status (`ativo`, `aguardando_aprovacao`, `pausado`, `rejeitado`, `excluido`).

- **Ações Rápidas por Anúncio:**

  - **Aprovar Anúncio:** Altera `status` para `"ativo"`.

  - **Rejeitar Anúncio:** Modal para digitar o motivo da rejeição e alterar `status` para `"rejeitado"`.

  - **Promover/Destacar Anúncio:** Alterna a flag `isPromoted` para destacar na Home do App.

  - **Excluir Anúncio:** Altera `status` para `"excluido"`.

  - **Visualizar Anúncio:** Drawer/Modal com a galeria de fotos completa (URLs Cloudinary), dados do anunciante e estatísticas (visualizações e cliques no WhatsApp).

#### 3. Gestão de Anunciantes & Verificação (`advertisers` e `users`)

- Tabela de Anunciantes exibindo: Nome Profissional, Razão Social/CPF/CNPJ, Cidade/UF, WhatsApp, Plano Atual e Status de Verificação.

- **Módulo de Aprovação de Selo de Verificação (Pendentes):**

  - Lista de anunciantes com `verificationStatus == 'pending'`.

  - Exibe o CPF/CNPJ e documento enviado.

  - Botão **"Aprovar Selo Verificado"**: Atualiza `isVerified: true` e `verificationStatus: 'verified'` no Firestore.

  - Botão **"Recusar Verificação"**: Altera status para `'unverified'`.

- Botão para **Bloquear/Desbloquear** conta do anunciante (`status: "blocked"` ou `"active"`).

#### 4. Gestão de Categorias e Subcategorias (`categories`)

- Tabela interativa para listar, criar, editar e desativar categorias.

- Permite adicionar novas subcategorias a uma categoria existente.

- Permite alterar a ordem de exibição (`order`).

#### 5. Gestão de Assinaturas e Pagamentos (`subscriptions` e `payments`)

- **Tabela de Assinaturas:** Exibe o plano contratado (Básico, Profissional, Premium), data de início, data de vencimento e status (`ACTIVE`, `EXPIRED`, `PENDING_PAYMENT`).

- Permite alterar manualmente o plano ou prorrogar o vencimento de um anunciante.

- **Tabela de Histórico de Transações PIX (Asaas):** Exibe ID do pagamento, anunciante, valor (R$), forma de pagamento e status (`RECEIVED`, `CONFIRMED`, `PENDING`).

#### 6. Moderador de Avaliações (`reviews`)

- Tabela de avaliações deixadas pelos usuários.

- Permite **Ocultar/Excluir** avaliações com conteúdo impróprio ou ofensivo (`status: "hidden"`).

---

### 🗄️ Estrutura exata das Coleções do Firebase Firestore que o app usa:

- `users`: `{ id, name, email, phone, role: 'user'|'advertiser'|'admin', status: 'active'|'blocked', createdAt }`

- `advertisers`: `{ id, userId, professionalName, companyName, cpfCnpj, description, whatsapp, city, neighborhood, coverageArea, isVerified: boolean, verificationStatus: 'pending'|'verified'|'unverified' }`

- `ads`: `{ id, advertiserId, advertiserName, title, description, categoryId, categoryName, subcategory, price, isQuoteOnly, city, stateUf, stateName, neighborhood, whatsapp, photos: string[], status: 'ativo'|'aguardando_aprovacao'|'pausado'|'rejeitado'|'excluido', isPromoted: boolean, viewsCount, whatsappClicksCount, createdAt }`

- `categories`: `{ id, name, icon, order, status: 'active'|'hidden', subcategories: string[] }`

- `subscriptions`: `{ id, advertiserId, planId, planName, startDate, expirationDate, status: 'ACTIVE'|'EXPIRED'|'PENDING_PAYMENT' }`

- `payments`: `{ id, advertiserId, planId, amount, paymentMethod: 'PIX', asaasPaymentId, status: 'RECEIVED'|'PENDING', createdAt }`

- `reviews`: `{ id, userId, userName, advertiserId, adId, rating: 1..5, comment, replyFromAdvertiser, status: 'published'|'hidden', createdAt }`

---

### 🎨 Design & Estilo UI:

- Visual Dashboard Executivo Premium com Dark Mode / Light Mode.

- Cores: Azul Escuro (`#1E3A5F`) para sidebar/header, Laranja/Amarelo (`#F97316`) para destaques e botões de ação principais.

- Usar Tailwind CSS, Shadcn UI (Card, Dialog, Dropdown, Table, Badge, Button, Input) e Lucide Icons.

- Incluir tela de configurações do Firebase onde o Admin possa inserir suas credenciais do Firebase (`apiKey`, `authDomain`, `projectId`, `storageBucket`, `messagingSenderId`, `appId`).

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/ea55a3de-301d-49ff-bb70-b17bd29ad827).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
