import { useState } from 'react'
import { supabase } from '../lib/supabase'

export default function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleLogin(e) {
    e.preventDefault()
    setLoading(true)
    setError('')

    const { error } = await supabase.auth.signInWithPassword({ email, password })

    if (error) {
      setError('E-mail ou senha incorretos.')
      setLoading(false)
    }
  }

  return (
    <div style={styles.wrap}>
      <div style={styles.card}>
        <div style={styles.brand}>
          castro<span style={{ color: 'var(--copper)' }}>ai</span>
        </div>
        <p style={styles.sub}>Dashboard de gestão</p>

        <form onSubmit={handleLogin} style={styles.form}>
          <div style={styles.field}>
            <label style={styles.label}>E-mail</label>
            <input
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              style={styles.input}
              placeholder="contato@castroai.com.br"
              required
            />
          </div>

          <div style={styles.field}>
            <label style={styles.label}>Senha</label>
            <input
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              style={styles.input}
              placeholder="••••••••"
              required
            />
          </div>

          {error && <p style={styles.error}>{error}</p>}

          <button type="submit" style={styles.btn} disabled={loading}>
            {loading ? 'Entrando...' : 'Entrar'}
          </button>
        </form>
      </div>
    </div>
  )
}

const styles = {
  wrap: {
    minHeight: '100vh',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    background: 'var(--bg)',
  },
  card: {
    background: 'var(--surface)',
    border: '0.5px solid var(--border)',
    borderRadius: 'var(--radius-lg)',
    padding: '2rem 2.5rem',
    width: '100%',
    maxWidth: '380px',
  },
  brand: {
    fontSize: '24px',
    fontWeight: '600',
    color: 'var(--text)',
    letterSpacing: '-0.5px',
    marginBottom: '4px',
  },
  sub: {
    fontSize: '12px',
    color: 'var(--hint)',
    textTransform: 'uppercase',
    letterSpacing: '0.8px',
    marginBottom: '2rem',
  },
  form: {
    display: 'flex',
    flexDirection: 'column',
    gap: '1rem',
  },
  field: {
    display: 'flex',
    flexDirection: 'column',
    gap: '6px',
  },
  label: {
    fontSize: '12px',
    color: 'var(--muted)',
  },
  input: {
    background: 'var(--surface2)',
    border: '0.5px solid var(--border2)',
    borderRadius: 'var(--radius-md)',
    padding: '10px 12px',
    color: 'var(--text)',
    fontSize: '14px',
    outline: 'none',
    transition: 'border-color .15s',
  },
  error: {
    fontSize: '12px',
    color: 'var(--red)',
    background: 'var(--red-bg)',
    padding: '8px 12px',
    borderRadius: 'var(--radius-sm)',
  },
  btn: {
    background: 'var(--copper)',
    color: '#1a0e00',
    border: 'none',
    borderRadius: 'var(--radius-md)',
    padding: '11px',
    fontWeight: '600',
    fontSize: '14px',
    marginTop: '0.5rem',
    transition: 'opacity .15s',
  },
}
