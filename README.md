# Castro AI · Dashboard

Dashboard de gestão para a Castro AI — clientes, campanhas, financeiro e pipeline comercial.

## Stack
- **Frontend**: React + Vite
- **Auth**: Supabase Auth
- **Banco**: Supabase (PostgreSQL)
- **Deploy**: Docker + Traefik no VPS

## Setup no VPS

### 1. Clonar o repositório
```bash
git clone <seu-repo> /root/castroai-dashboard
cd /root/castroai-dashboard
```

### 2. Configurar variáveis de ambiente
```bash
cp .env.example .env
nano .env
```

Preencher:
```
SUPABASE_URL=https://xxxx.supabase.co
SUPABASE_ANON_KEY=eyxxxx
SUPABASE_SERVICE_KEY=eyxxxx
```

### 3. Criar usuário no Supabase Auth
No painel do Supabase → Authentication → Users → Add user:
- Email: contato@castroai.com.br
- Senha: (sua senha)

### 4. Subir os containers
```bash
docker-compose up -d --build
```

### 5. Apontar o DNS
No seu provedor de DNS, adicionar registro A:
- Nome: `app`
- Valor: IP do seu VPS

O Traefik cuida do SSL automaticamente via Let's Encrypt.

## Acesso
`https://app.castroai.com.br`

## Adicionar campanhas Meta (após System User)
Quando o System User estiver criado e o token permanente gerado:
1. Inserir na tabela `integracoes` do Supabase
2. Descomentar a integração na página `Campanhas.jsx`

## Estrutura
```
frontend/
├── src/
│   ├── pages/
│   │   ├── Login.jsx
│   │   ├── Dashboard.jsx
│   │   ├── Clientes.jsx
│   │   ├── Financeiro.jsx
│   │   ├── Kanban.jsx
│   │   └── Campanhas.jsx
│   ├── components/
│   │   └── Sidebar.jsx
│   └── lib/
│       └── supabase.js
```
