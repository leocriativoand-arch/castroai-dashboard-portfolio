import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

const TOKEN = 'YOUR_META_SYSTEM_USER_TOKEN'

function scoreColor(score) {
  if (score >= 70) return { color: 'var(--green)', bg: 'var(--green-bg)', label: 'Saudável' }
  if (score >= 40) return { color: 'var(--amber)', bg: 'var(--amber-bg)', label: 'Atenção' }
  return { color: 'var(--red)', bg: 'var(--red-bg)', label: 'Risco' }
}

export default function Alertas() {
  const [clientes, setClientes] = useState([])
  const [loading, setLoading] = useState(true)
  const [briefing, setBriefing] = useState(null)
  const [loadingBriefing, setLoadingBriefing] = useState(false)
  const [alertas, setAlertas] = useState([])
  const [loadingAlertas, setLoadingAlertas] = useState(false)

  useEffect(() => {
    async function init() {
      const { data } = await supabase
        .from('clientes')
        .select('*, segmentos(nome)')
        .eq('status', 'ativo')
        .order('nome')
      setClientes(data || [])
      setLoading(false)
      if (data?.length) calcularAlertas(data)
    }
    init()
  }, [])

  async function calcularAlertas(lista) {
    setLoadingAlertas(true)
    const novosAlertas = []
    const hoje = new Date()

    for (const c of lista) {
      // Financeiro — vencimento próximo
      const { data: fin } = await supabase
        .from('financeiro')
        .select('*')
        .eq('cliente_id', c.id)
        .eq('status', 'pendente')
        .order('vencimento', { ascending: true })
        .limit(1)

      if (fin?.length) {
        const venc = new Date(fin[0].vencimento)
        const dias = Math.ceil((venc - hoje) / (1000 * 60 * 60 * 24))
        if (dias <= 5 && dias >= 0) {
          novosAlertas.push({ tipo: 'atencao', cliente: c.nome, msg: `Pagamento vence em ${dias} dia${dias !== 1 ? 's' : ''}`, icone: '💰', prioridade: 1 })
        } else if (dias < 0) {
          novosAlertas.push({ tipo: 'erro', cliente: c.nome, msg: `Pagamento em atraso há ${Math.abs(dias)} dia${Math.abs(dias) !== 1 ? 's' : ''}`, icone: '🚨', prioridade: 0 })
        }
      }

      // Interações — sem contato há mais de 15 dias
      const { data: inter } = await supabase
        .from('interacoes')
        .select('criado_em')
        .eq('cliente_id', c.id)
        .order('criado_em', { ascending: false })
        .limit(1)

      if (!inter?.length) {
        novosAlertas.push({ tipo: 'atencao', cliente: c.nome, msg: 'Nenhuma interação registrada ainda', icone: '💬', prioridade: 2 })
      } else {
        const diasSemContato = Math.floor((hoje - new Date(inter[0].criado_em)) / (1000 * 60 * 60 * 24))
        if (diasSemContato > 15) {
          novosAlertas.push({ tipo: 'atencao', cliente: c.nome, msg: `Sem interação há ${diasSemContato} dias`, icone: '💬', prioridade: 2 })
        }
      }

      // Tarefas atrasadas
      const { data: tarefas } = await supabase
        .from('tarefas')
        .select('titulo, vencimento')
        .eq('cliente_id', c.id)
        .eq('status', 'pendente')
        .lt('vencimento', hoje.toISOString().split('T')[0])

      if (tarefas?.length) {
        novosAlertas.push({ tipo: 'erro', cliente: c.nome, msg: `${tarefas.length} tarefa${tarefas.length !== 1 ? 's' : ''} atrasada${tarefas.length !== 1 ? 's' : ''}`, icone: '✅', prioridade: 1 })
      }
    }

    novosAlertas.sort((a, b) => a.prioridade - b.prioridade)
    setAlertas(novosAlertas)
    setLoadingAlertas(false)
  }

  async function gerarBriefing() {
    setLoadingBriefing(true)
    setBriefing(null)
    try {
      const payload = clientes.filter(c => c.conta_id).map(c => ({ nome: c.nome, conta_id: c.conta_id, token: TOKEN }))
      const res = await fetch('https://relatorios.castroai.com.br/briefing', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ clientes: payload })
      })
      const data = await res.json()
      setBriefing(data.briefing || 'Erro ao gerar briefing.')
    } catch(e) {
      setBriefing('Erro ao conectar com o servidor.')
    }
    setLoadingBriefing(false)
  }

  const tipoStyle = {
    erro: { color: 'var(--red)', bg: 'var(--red-bg)', icone: '🔴' },
    atencao: { color: 'var(--amber)', bg: 'var(--amber-bg)', icone: '🟡' },
    sucesso: { color: 'var(--green)', bg: 'var(--green-bg)', icone: '🟢' },
  }

  if (loading) return <div style={st.loading}>Carregando...</div>

  return (
    <div>
      <div style={st.header}>
        <div>
          <h1 style={st.title}>Central de Inteligência</h1>
          <p style={st.sub}>Monitoramento geral da carteira de clientes</p>
        </div>
        <button onClick={gerarBriefing} disabled={loadingBriefing} style={st.btnBriefing}>
          {loadingBriefing ? '⟳ Gerando...' : '☀️ Briefing do dia'}
        </button>
      </div>

      {/* Briefing */}
      {briefing && (
        <div style={st.briefingCard}>
          <div style={st.briefingHeader}>
            <span style={st.briefingTitle}>☀️ Briefing do dia — {new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: 'long' })}</span>
            <button onClick={() => setBriefing(null)} style={st.closeBtn}>✕</button>
          </div>
          <div style={st.briefingTexto}>{briefing}</div>
        </div>
      )}

      {/* Alertas automáticos */}
      <div style={st.secaoHeader}>
        <div style={st.secaoTitulo}>🔔 Alertas automáticos</div>
        <div style={st.secaoSub}>{alertas.length} alerta{alertas.length !== 1 ? 's' : ''} encontrado{alertas.length !== 1 ? 's' : ''}</div>
      </div>

      {loadingAlertas && <div style={st.loading}>Calculando alertas...</div>}

      {!loadingAlertas && alertas.length === 0 && (
        <div style={st.emptyAlertas}>
          <div style={{ fontSize: '32px', marginBottom: '8px' }}>🟢</div>
          <div style={{ fontSize: '14px', fontWeight: '500', color: 'var(--text)' }}>Tudo em ordem!</div>
          <div style={{ fontSize: '12px', color: 'var(--muted)', marginTop: '4px' }}>Nenhum alerta para hoje</div>
        </div>
      )}

      <div style={st.alertasList}>
        {alertas.map((a, i) => {
          const s = tipoStyle[a.tipo] || tipoStyle.atencao
          return (
            <div key={i} style={{ ...st.alertaItem, borderLeft: `3px solid ${s.color}` }}>
              <span style={{ fontSize: '16px' }}>{a.icone}</span>
              <div style={st.alertaBody}>
                <div style={st.alertaCliente}>{a.cliente}</div>
                <div style={st.alertaMsg}>{a.msg}</div>
              </div>
              <span style={{ ...st.alertaBadge, color: s.color, background: s.bg }}>
                {a.tipo === 'erro' ? 'Urgente' : 'Atenção'}
              </span>
            </div>
          )
        })}
      </div>

      {/* Visão geral da carteira */}
      <div style={{ ...st.secaoHeader, marginTop: '24px' }}>
        <div style={st.secaoTitulo}>👥 Visão geral da carteira</div>
        <div style={st.secaoSub}>{clientes.length} clientes ativos</div>
      </div>

      <div style={st.grid}>
        {clientes.map(c => (
          <div key={c.id} style={st.clienteCard}>
            <div style={st.clienteHeader}>
              <div style={st.avatar}>{c.nome.split(' ').slice(0,2).map(n=>n[0]).join('').toUpperCase()}</div>
              <div style={st.clienteInfo}>
                <div style={st.clienteNome}>{c.nome}</div>
                <div style={st.clienteSeg}>{c.segmentos?.nome || '—'}</div>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '4px' }}>
                <div style={{ fontSize: '12px', color: 'var(--copper)', fontWeight: '500' }}>
                  R$ {(c.valor_contrato || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                </div>
                {!c.conta_id && (
                  <span style={{ fontSize: '10px', padding: '2px 8px', borderRadius: '20px', background: 'var(--amber-bg)', color: 'var(--amber)', fontWeight: '500' }}>
                    ⏳ Aguardando integração
                  </span>
                )}
              </div>
            </div>
            <div style={st.clienteMeta}>
              <span style={st.metaItem}>📅 Vence dia {c.vencimento_dia || '—'}</span>
              <span style={st.metaItem}>📱 {(c.plataformas || []).join(', ') || '—'}</span>
            </div>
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
  btnBriefing: { background: 'var(--copper)', color: '#1a0e00', border: 'none', borderRadius: 'var(--radius-md)', padding: '8px 16px', fontSize: '13px', fontWeight: '600', cursor: 'pointer' },
  briefingCard: { background: 'var(--surface)', border: '0.5px solid var(--copper-dim)', borderRadius: 'var(--radius-lg)', padding: '1.25rem', marginBottom: '1.25rem' },
  briefingHeader: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px' },
  briefingTitle: { fontSize: '13px', fontWeight: '600', color: 'var(--copper)' },
  briefingTexto: { fontSize: '13px', color: 'var(--text)', lineHeight: '1.7', whiteSpace: 'pre-wrap' },
  closeBtn: { background: 'none', border: 'none', color: 'var(--muted)', fontSize: '16px', cursor: 'pointer' },
  secaoHeader: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px' },
  secaoTitulo: { fontSize: '13px', fontWeight: '600', color: 'var(--text)' },
  secaoSub: { fontSize: '11px', color: 'var(--hint)' },
  alertasList: { display: 'flex', flexDirection: 'column', gap: '6px', marginBottom: '8px' },
  alertaItem: { background: 'var(--surface)', border: '0.5px solid var(--border)', borderRadius: 'var(--radius-md)', padding: '10px 14px', display: 'flex', alignItems: 'center', gap: '12px' },
  alertaBody: { flex: 1 },
  alertaCliente: { fontSize: '12px', fontWeight: '600', color: 'var(--text)', marginBottom: '2px' },
  alertaMsg: { fontSize: '12px', color: 'var(--muted)' },
  alertaBadge: { fontSize: '10px', padding: '2px 8px', borderRadius: '20px', fontWeight: '500', whiteSpace: 'nowrap' },
  emptyAlertas: { background: 'var(--surface)', border: '0.5px solid var(--border)', borderRadius: 'var(--radius-lg)', padding: '2rem', textAlign: 'center', marginBottom: '8px' },
  grid: { display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '10px' },
  clienteCard: { background: 'var(--surface)', border: '0.5px solid var(--border)', borderRadius: 'var(--radius-lg)', padding: '1rem' },
  clienteHeader: { display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px' },
  avatar: { width: '36px', height: '36px', borderRadius: '50%', background: 'var(--copper-bg)', color: 'var(--copper)', border: '0.5px solid var(--copper-dim)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '11px', fontWeight: '600', flexShrink: 0 },
  clienteInfo: { flex: 1 },
  clienteNome: { fontSize: '13px', fontWeight: '500', color: 'var(--text)' },
  clienteSeg: { fontSize: '11px', color: 'var(--muted)' },
  clienteMeta: { display: 'flex', gap: '12px' },
  metaItem: { fontSize: '11px', color: 'var(--hint)' },
}
