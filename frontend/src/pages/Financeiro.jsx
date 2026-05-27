import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

const statusMap = {
  pago: { label: 'Pago', color: 'var(--green)', bg: 'var(--green-bg)' },
  pendente: { label: 'Pendente', color: 'var(--amber)', bg: 'var(--amber-bg)' },
  atraso: { label: 'Em atraso', color: 'var(--red)', bg: 'var(--red-bg)' },
}

function Badge({ status }) {
  const s = statusMap[status] || statusMap.pendente
  return <span style={{ ...B.badge, color: s.color, background: s.bg }}>{s.label}</span>
}

export default function Financeiro() {
  const [registros, setRegistros] = useState([])
  const [loading, setLoading] = useState(true)
  const [mes, setMes] = useState(new Date().getMonth() + 1)
  const [ano, setAno] = useState(new Date().getFullYear())
  const [atualizando, setAtualizando] = useState(null)

  useEffect(() => { fetchFinanceiro() }, [mes, ano])

  async function fetchFinanceiro() {
    setLoading(true)
    const { data } = await supabase
      .from('financeiro')
      .select('*, clientes(nome)')
      .eq('mes', mes)
      .eq('ano', ano)
      .order('vencimento', { ascending: true })
    setRegistros(data || [])
    setLoading(false)
  }

  async function marcarPago(id) {
    setAtualizando(id)
    const { error } = await supabase
      .from('financeiro')
      .update({ status: 'pago', pago_em: new Date().toISOString() })
      .eq('id', id)
    if (!error) {
      setRegistros(prev => prev.map(r => r.id === id ? { ...r, status: 'pago', pago_em: new Date().toISOString() } : r))
    }
    setAtualizando(null)
  }

  async function marcarPendente(id) {
    setAtualizando(id)
    const { error } = await supabase
      .from('financeiro')
      .update({ status: 'pendente', pago_em: null })
      .eq('id', id)
    if (!error) {
      setRegistros(prev => prev.map(r => r.id === id ? { ...r, status: 'pendente', pago_em: null } : r))
    }
    setAtualizando(null)
  }

  const total = registros.reduce((a, r) => a + (r.valor || 0), 0)
  const pago = registros.filter(r => r.status === 'pago').reduce((a, r) => a + r.valor, 0)
  const pendente = registros.filter(r => r.status === 'pendente').reduce((a, r) => a + r.valor, 0)
  const atraso = registros.filter(r => r.status === 'atraso').reduce((a, r) => a + r.valor, 0)

  const meses = ['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro']

  return (
    <div>
      <div style={B.header}>
        <h1 style={B.title}>Financeiro</h1>
        <div style={B.ctrl}>
          <select value={mes} onChange={e => setMes(Number(e.target.value))} style={B.select}>
            {meses.map((m, i) => <option key={i} value={i + 1}>{m}</option>)}
          </select>
          <select value={ano} onChange={e => setAno(Number(e.target.value))} style={B.select}>
            {[2025, 2026, 2027].map(a => <option key={a} value={a}>{a}</option>)}
          </select>
        </div>
      </div>

      <div style={B.metrics}>
        <div style={B.metric}><div style={B.metricLabel}>MRR projetado</div><div style={{ ...B.metricVal, color: 'var(--copper)' }}>R$ {total.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</div></div>
        <div style={B.metric}><div style={B.metricLabel}>Recebido</div><div style={{ ...B.metricVal, color: 'var(--green)' }}>R$ {pago.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</div></div>
        <div style={B.metric}><div style={B.metricLabel}>Pendente</div><div style={{ ...B.metricVal, color: 'var(--amber)' }}>R$ {pendente.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</div></div>
        <div style={B.metric}><div style={B.metricLabel}>Em atraso</div><div style={{ ...B.metricVal, color: 'var(--red)' }}>R$ {atraso.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</div></div>
      </div>

      <div style={B.card}>
        {loading && <p style={B.empty}>Carregando...</p>}
        {!loading && registros.length === 0 && <p style={B.empty}>Nenhum registro para este período.</p>}
        {registros.map((r, i) => (
          <div key={r.id} style={{ ...B.row, ...(i === registros.length - 1 ? { borderBottom: 'none' } : {}) }}>
            <div style={B.info}>
              <div style={B.nome}>{r.clientes?.nome || '—'}</div>
              <div style={B.sub}>
                Vencimento: {r.vencimento ? new Date(r.vencimento).toLocaleDateString('pt-BR') : '—'}
                {r.pago_em && <span style={{ color: 'var(--green)', marginLeft: '8px' }}>· Pago em {new Date(r.pago_em).toLocaleDateString('pt-BR')}</span>}
              </div>
            </div>
            <Badge status={r.status} />
            <div style={B.valor}>R$ {r.valor.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</div>
            <div style={B.acoes}>
              {r.status !== 'pago' ? (
                <button
                  onClick={() => marcarPago(r.id)}
                  disabled={atualizando === r.id}
                  style={B.btnPago}
                >
                  {atualizando === r.id ? '...' : '✓ Marcar pago'}
                </button>
              ) : (
                <button
                  onClick={() => marcarPendente(r.id)}
                  disabled={atualizando === r.id}
                  style={B.btnDesfazer}
                >
                  {atualizando === r.id ? '...' : 'Desfazer'}
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

const B = {
  header: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem' },
  title: { fontSize: '16px', fontWeight: '500', color: 'var(--text)' },
  ctrl: { display: 'flex', gap: '8px' },
  select: { fontSize: '12px', padding: '6px 10px', border: '0.5px solid var(--border2)', borderRadius: 'var(--radius-md)', background: 'var(--surface2)', color: 'var(--text)', cursor: 'pointer' },
  metrics: { display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '8px', marginBottom: '1.25rem' },
  metric: { background: 'var(--surface)', border: '0.5px solid var(--border)', borderRadius: 'var(--radius-md)', padding: '12px' },
  metricLabel: { fontSize: '10px', color: 'var(--hint)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '6px' },
  metricVal: { fontSize: '18px', fontWeight: '500' },
  card: { background: 'var(--surface)', border: '0.5px solid var(--border)', borderRadius: 'var(--radius-lg)', padding: '0 1rem' },
  row: { display: 'flex', alignItems: 'center', gap: '12px', padding: '12px 0', borderBottom: '0.5px solid var(--border)' },
  info: { flex: 1 },
  nome: { fontSize: '13px', fontWeight: '500', color: 'var(--text)' },
  sub: { fontSize: '11px', color: 'var(--muted)', marginTop: '2px' },
  badge: { display: 'inline-block', padding: '3px 10px', borderRadius: '20px', fontSize: '10px', fontWeight: '500', whiteSpace: 'nowrap' },
  valor: { fontSize: '13px', fontWeight: '500', color: 'var(--text)', minWidth: '90px', textAlign: 'right' },
  acoes: { minWidth: '110px', textAlign: 'right' },
  btnPago: { background: 'var(--green-bg)', color: 'var(--green)', border: '0.5px solid var(--green)', borderRadius: 'var(--radius-md)', padding: '5px 10px', fontSize: '11px', fontWeight: '500', cursor: 'pointer' },
  btnDesfazer: { background: 'var(--surface2)', color: 'var(--muted)', border: '0.5px solid var(--border2)', borderRadius: 'var(--radius-md)', padding: '5px 10px', fontSize: '11px', cursor: 'pointer' },
  empty: { padding: '2rem', color: 'var(--muted)', fontSize: '13px', textAlign: 'center' },
}
