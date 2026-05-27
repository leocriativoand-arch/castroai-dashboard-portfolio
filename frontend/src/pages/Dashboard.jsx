import Configuracoes from './Configuracoes'
import Alertas from './Alertas'
import Tarefas from './Tarefas'
import { useState } from 'react'
import Sidebar from '../components/Sidebar'
import Clientes from './Clientes'
import Campanhas from './Campanhas'
import Financeiro from './Financeiro'
import Kanban from './Kanban'
import Relatorios from './Relatorios'

const pages = {
  clientes: Clientes,
  campanhas: Campanhas,
  financeiro: Financeiro,
  kanban: Kanban,
  tarefas: Tarefas,
  alertas: Alertas,
  relatorios: Relatorios,
  config: Configuracoes,
}

function Placeholder({ icon, title, text }) {
  return (
    <div>
      <h1 style={{ fontSize: '16px', fontWeight: '500', color: 'var(--text)', marginBottom: '1.25rem' }}>{title}</h1>
      <div style={{ background: 'var(--surface)', border: '0.5px solid var(--border)', borderRadius: 'var(--radius-lg)', padding: '2.5rem', maxWidth: '400px', textAlign: 'center' }}>
        <div style={{ fontSize: '36px', marginBottom: '1rem' }}>{icon}</div>
        <p style={{ fontSize: '13px', color: 'var(--muted)', lineHeight: '1.6' }}>{text}</p>
      </div>
    </div>
  )
}

export default function Dashboard() {
  const [page, setPage] = useState('clientes')
  const Page = pages[page] || pages.clientes

  return (
    <div style={styles.wrap}>
      <Sidebar active={page} onNavigate={setPage} />
      <main style={styles.main}>
        <Page />
      </main>
    </div>
  )
}

const styles = {
  wrap: { display: 'flex', minHeight: '100vh' },
  main: { flex: 1, padding: '1.5rem 2rem', overflow: 'auto', minWidth: 0 },
}
