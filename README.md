# Castro AI Dashboard

Dashboard completo de gestão de agência de tráfego pago, desenvolvido com React, Node.js, Supabase e integração com APIs do Meta Ads e Claude AI.

## 🚀 Funcionalidades

### CRM de Clientes
- Cards com perfil estratégico gerado por IA
- Score de saúde do cliente (financeiro + performance + relacionamento)
- Histórico de interações e tarefas
- Histórico financeiro completo
- Onboarding digital com link único por cliente

### BI de Campanhas (Meta Ads)
- KPIs interativos estilo Google Ads
- Gráfico de linha por métrica selecionada
- Breakdown por horário, gênero, idade e dispositivo
- Criativos com métricas de performance
- Saldo da conta em tempo real

### Inteligência Artificial (Claude API)
- Diagnóstico automático por cliente
- Sugestões de campanhas aprofundadas respeitando contexto do negócio
- Briefing diário da carteira completa
- Score de saúde calculado com dados reais
- Perfil estratégico gerado automaticamente
- Relatório em HTML personalizado por cliente

### CRM Operacional
- Pipeline Kanban comercial
- Tarefas com prioridade e vencimento
- Central de alertas automáticos
- Financeiro mensal automatizado via n8n

### Configurações
- Gestão de integrações Meta Ads
- Base de conhecimento por cliente (contexto estratégico para IA)
- Dados da agência
- Segmentos customizáveis

## 🛠️ Stack Técnica

- **Frontend:** React + Vite + CSS-in-JS
- **Backend:** Node.js + Express
- **Banco de dados:** Supabase (PostgreSQL)
- **Autenticação:** Supabase Auth
- **IA:** Anthropic Claude API (Sonnet + Haiku)
- **Ads:** Meta Marketing API
- **Automação:** n8n
- **Infraestrutura:** Docker + Traefik + VPS

## ⚙️ Configuração

### Variáveis necessárias

**Frontend** (`frontend/src/lib/supabase.js`):
SUPABASE_URL=YOUR_SUPABASE_URL
SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY
**Backend** (`.env`):
ANTHROPIC_KEY=YOUR_ANTHROPIC_KEY
PORT=3000
SUPABASE_URL=YOUR_SUPABASE_URL
SUPABASE_KEY=YOUR_SUPABASE_SERVICE_KEY
**Meta Ads:**
META_SYSTEM_USER_TOKEN=YOUR_META_SYSTEM_USER_TOKEN

### Deploy com Docker

```bash
docker-compose up -d
```

## 📸 Screenshots

> Dashboard em produção em `app.castroai.com.br`

## 📄 Arquitetura
castroai-dashboard/
├── frontend/          # React + Vite
│   └── src/
│       ├── pages/     # Clientes, Campanhas, Financeiro, etc.
│       ├── components/ # Sidebar
│       └── lib/       # Supabase client
├── backend/           # Node.js (estrutura base)
└── docker-compose.yml
## 🔗 Serviços externos necessários

- [Supabase](https://supabase.com) — banco de dados e autenticação
- [Anthropic](https://anthropic.com) — Claude API
- [Meta for Developers](https://developers.facebook.com) — Marketing API
- [n8n](https://n8n.io) — automações

---

Desenvolvido por **Leonardo Castro** — [Castro AI](https://castroai.com.br)
