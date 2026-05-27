import { supabase } from '../lib/supabase'

const nav = [
  { id: 'clientes', label: 'Clientes ativos', icon: '👥' },
  { id: 'campanhas', label: 'Campanhas', icon: '📊' },
  { id: 'financeiro', label: 'Financeiro', icon: '💰' },
  { id: 'tarefas', label: 'Tarefas', icon: '✅' }, 
  { id: 'kanban', label: 'Pipeline', icon: '🗂️' },
  { id: 'alertas', label: 'Alertas', icon: '🔔' },
  { id: 'relatorios', label: 'Relatórios', icon: '📄' },
]

const navBottom = [
  { id: 'config', label: 'Configurações', icon: '⚙️' },
]

export default function Sidebar({ active, onNavigate }) {
  async function handleLogout() {
    await supabase.auth.signOut()
  }

  const now = new Date()
  const mes = now.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })

  return (
    <aside style={styles.sidebar}>
      <div style={styles.brand}>
        <div style={styles.brandName}>
          castro<span style={{ color: 'var(--copper)' }}>ai</span>
        </div>
        <div style={styles.brandSub}>gestão · hub</div>
      </div>

      <nav style={styles.nav}>
        {nav.map(item => (
          <button
            key={item.id}
            onClick={() => onNavigate(item.id)}
            style={{
              ...styles.navItem,
              ...(active === item.id ? styles.navActive : {}),
            }}
          >
            <span style={styles.icon}>{item.icon}</span>
            {item.label}
          </button>
        ))}
      </nav>

      <div style={styles.divider} />

      <nav style={styles.nav}>
        {navBottom.map(item => (
          <button
            key={item.id}
            onClick={() => onNavigate(item.id)}
            style={{
              ...styles.navItem,
              ...(active === item.id ? styles.navActive : {}),
            }}
          >
            <span style={styles.icon}>{item.icon}</span>
            {item.label}
          </button>
        ))}
      </nav>

      <div style={styles.footer}>
        <div style={styles.footerDate}>{mes}</div>
        <button onClick={handleLogout} style={styles.logoutBtn}>
          Sair
        </button>
      </div>
    </aside>
  )
}

const styles = {
  sidebar: {
    width: '200px',
    flexShrink: 0,
    background: 'var(--surface)',
    borderRight: '0.5px solid var(--border)',
    display: 'flex',
    flexDirection: 'column',
    minHeight: '100vh',
  },
  brand: {
    padding: '1.25rem 16px 1rem',
    borderBottom: '0.5px solid var(--border)',
    marginBottom: '8px',
  },
  brandName: {
    fontSize: '18px',
    fontWeight: '600',
    color: 'var(--text)',
    letterSpacing: '-0.4px',
  },
  brandSub: {
    fontSize: '10px',
    color: 'var(--hint)',
    letterSpacing: '0.8px',
    textTransform: 'uppercase',
    marginTop: '2px',
  },
  nav: {
    display: 'flex',
    flexDirection: 'column',
    gap: '2px',
    padding: '0 8px',
  },
  navItem: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    padding: '9px 10px',
    fontSize: '13px',
    color: 'var(--muted)',
    background: 'none',
    border: 'none',
    borderRadius: 'var(--radius-md)',
    textAlign: 'left',
    cursor: 'pointer',
    transition: 'all .15s',
    borderLeft: '2px solid transparent',
  },
  navActive: {
    color: 'var(--copper)',
    background: 'var(--copper-bg)',
    fontWeight: '500',
    borderLeft: '2px solid var(--copper)',
  },
  icon: {
    fontSize: '15px',
    flexShrink: 0,
  },
  divider: {
    height: '0.5px',
    background: 'var(--border)',
    margin: '8px 16px',
  },
  footer: {
    marginTop: 'auto',
    padding: '12px 16px',
    borderTop: '0.5px solid var(--border)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  footerDate: {
    fontSize: '11px',
    color: 'var(--hint)',
    textTransform: 'capitalize',
  },
  logoutBtn: {
    fontSize: '11px',
    color: 'var(--hint)',
    background: 'none',
    border: 'none',
    cursor: 'pointer',
    padding: '0',
  },
}
