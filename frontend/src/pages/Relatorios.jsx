import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

const TOKEN = 'YOUR_META_SYSTEM_USER_TOKEN'

const periodos = [
  { label: 'Últimos 7 dias', value: '7' },
  { label: 'Últimos 30 dias', value: '30' },
  { label: 'Últimos 60 dias', value: '60' },
  { label: 'Últimos 90 dias', value: '90' },
]

export default function Relatorios() {
  const [clientes, setClientes] = useState([])
  const [loading, setLoading] = useState(true)
  const [periodo, setPeriodo] = useState('60')

  useEffect(() => {
    async function init() {
      const { data } = await supabase
        .from('clientes')
        .select('id, nome, conta_id, status')
        .eq('status', 'ativo')
        .order('nome')
      setClientes(data || [])
      setLoading(false)
    }
    init()
  }, [])

  function gerarRelatorio(cliente) {
    const params = new URLSearchParams({
      cliente: cliente.nome,
      conta: cliente.conta_id,
      token: TOKEN,
      dias: periodo
    })
    window.open(`https://relatorios.castroai.com.br/?${params}`, '_blank')
  }

  if (loading) return <div style={st.loading}>Carregando clientes...</div>

  return (
    <div>
      <div style={st.header}>
        <div>
          <h1 style={st.title}>Relatórios</h1>
          <p style={st.sub}>Geração automática via Meta Ads API</p>
        </div>
        <select value={periodo} onChange={e => setPeriodo(e.target.value)} style={st.select}>
          {periodos.map(p => <option key={p.value} value={p.value}>{p.label}</option>)}
        </select>
      </div>

      <div style={st.grid}>
        {clientes.map(c => (
          <div key={c.id} style={st.card}>
            <div style={st.avatar}>{c.nome.split(' ').slice(0, 2).map(n => n[0]).join('').toUpperCase()}</div>
            <div style={st.info}>
              <div style={st.nome}>{c.nome}</div>
              <div style={st.conta}>ID: {c.conta_id}</div>
            </div>
            <button onClick={() => gerarRelatorio(c)} style={st.btn}>
              📄 Gerar relatório
            </button>
          </div>
        ))}
      </div>
    </div>
  )
}

const st = {
  loading: { color: 'var(--muted)', fontSize: '13px', padding: '2rem' },
  header: { display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: '1.25rem' },
  title: { fontSize: '16px', fontWeight: '500', color: 'var(--text)', marginBottom: '2px' },
  sub: { fontSize: '12px', color: 'var(--muted)' },
  select: { fontSize: '12px', padding: '6px 10px', border: '0.5px solid var(--border2)', borderRadius: 'var(--radius-md)', background: 'var(--surface2)', color: 'var(--text)', cursor: 'pointer' },
  grid: { display: 'flex', flexDirection: 'column', gap: '8px' },
  card: { background: 'var(--surface)', border: '0.5px solid var(--border)', borderRadius: 'var(--radius-lg)', padding: '1rem', display: 'flex', alignItems: 'center', gap: '12px' },
  avatar: { width: '40px', height: '40px', borderRadius: '50%', background: 'var(--copper-bg)', color: 'var(--copper)', border: '0.5px solid var(--copper-dim)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '12px', fontWeight: '600', flexShrink: 0 },
  info: { flex: 1 },
  nome: { fontSize: '14px', fontWeight: '500', color: 'var(--text)', marginBottom: '2px' },
  conta: { fontSize: '11px', color: 'var(--muted)' },
  btn: { background: 'var(--copper)', color: '#1a0e00', border: 'none', borderRadius: 'var(--radius-md)', padding: '8px 14px', fontSize: '12px', fontWeight: '600', cursor: 'pointer', whiteSpace: 'nowrap' },
}
