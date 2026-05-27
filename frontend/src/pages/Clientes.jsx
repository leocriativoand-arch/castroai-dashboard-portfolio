import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

const statusMap = {
  ativo: { label: 'Ativo', color: 'var(--green)', bg: 'var(--green-bg)' },
  inativo: { label: 'Inativo', color: 'var(--muted)', bg: 'var(--surface2)' },
  pendente: { label: 'Em verificação', color: 'var(--amber)', bg: 'var(--amber-bg)' },
}

const TOKEN = 'YOUR_META_SYSTEM_USER_TOKEN'
const plataformasOpcoes = ['Meta Ads', 'Google Ads', 'TikTok Ads', 'Instagram']
const tiposInteracao = [
  { id: 'nota', label: '📝 Nota', color: 'var(--muted)' },
  { id: 'reuniao', label: '📅 Reunião', color: 'var(--blue)' },
  { id: 'ligacao', label: '📞 Ligação', color: 'var(--green)' },
  { id: 'email', label: '✉️ E-mail', color: 'var(--amber)' },
  { id: 'whatsapp', label: '💬 WhatsApp', color: 'var(--green)' },
]
const meses = ['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez']
const statusFinMap = {
  pago: { color: 'var(--green)', bg: 'var(--green-bg)', label: 'Pago' },
  pendente: { color: 'var(--amber)', bg: 'var(--amber-bg)', label: 'Pendente' },
  atraso: { color: 'var(--red)', bg: 'var(--red-bg)', label: 'Em atraso' },
}
const formVazio = { nome: '', segmento_id: '', valor_contrato: '', status: 'ativo', plataformas: [], conta_id: '', vencimento_dia: '', objetivo: '', publico_ideal: '', resumo_negocio: '' }

function scoreColor(score) {
  if (score >= 70) return { color: 'var(--green)', bg: 'var(--green-bg)', label: 'Saudável' }
  if (score >= 40) return { color: 'var(--amber)', bg: 'var(--amber-bg)', label: 'Atenção' }
  return { color: 'var(--red)', bg: 'var(--red-bg)', label: 'Risco' }
}

function ScoreIndicador({ score, detalhes }) {
  if (score === null) return null
  const s = scoreColor(score)
  return (
    <div style={{ background: s.bg, borderRadius: 'var(--radius-md)', padding: '10px 12px', marginBottom: '12px' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
        <div style={{ fontSize: '11px', color: s.color, fontWeight: '600' }}>🏥 Saúde do cliente</div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <span style={{ fontSize: '11px', color: s.color }}>{s.label}</span>
          <span style={{ fontSize: '20px', fontWeight: '700', color: s.color }}>{score}</span>
          <span style={{ fontSize: '10px', color: s.color }}>/100</span>
        </div>
      </div>
      <div style={{ background: 'rgba(0,0,0,0.15)', borderRadius: '4px', height: '6px', overflow: 'hidden' }}>
        <div style={{ width: `${score}%`, height: '100%', background: s.color, borderRadius: '4px', transition: 'width .5s' }} />
      </div>
      {detalhes && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '6px', marginTop: '8px' }}>
          {[
            { label: 'Financeiro', val: detalhes.financeiro, max: 40 },
            { label: 'Performance', val: detalhes.performance, max: 40 },
            { label: 'Relacionamento', val: detalhes.relacionamento, max: 20 },
          ].map((d, i) => (
            <div key={i} style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '10px', color: s.color, opacity: 0.8 }}>{d.label}</div>
              <div style={{ fontSize: '12px', fontWeight: '600', color: s.color }}>{d.val}/{d.max}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

function Avatar({ nome }) {
  return <div style={st.avatar}>{nome.split(' ').slice(0,2).map(n=>n[0]).join('').toUpperCase()}</div>
}
function Badge({ status }) {
  const s = statusMap[status] || statusMap.ativo
  return <span style={{ ...st.badge, color: s.color, background: s.bg }}>{s.label}</span>
}
function TipoBadge({ tipo }) {
  const t = tiposInteracao.find(t => t.id === tipo) || tiposInteracao[0]
  return <span style={{ fontSize: '10px', color: t.color, fontWeight: '500' }}>{t.label}</span>
}

function CardCliente({ cliente, onEditar, onAddInteracao, onVerHistorico }) {
  const [interacoes, setInteracoes] = useState([])
  const [loadingInt, setLoadingInt] = useState(true)
  const [score, setScore] = useState(null)
  const [scoreDetalhes, setScoreDetalhes] = useState(null)
  const [loadingScore, setLoadingScore] = useState(false)

  useEffect(() => {
    supabase.from('interacoes').select('*').eq('cliente_id', cliente.id)
      .order('criado_em', { ascending: false }).limit(3)
      .then(({ data }) => { setInteracoes(data || []); setLoadingInt(false) })

    if (cliente.conta_id) {
      setLoadingScore(true)
      fetch('https://relatorios.castroai.com.br/score', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ cliente_id: cliente.id, conta_id: cliente.conta_id, token: TOKEN })
      }).then(r => r.json()).then(d => {
        if (d.score !== undefined) { setScore(d.score); setScoreDetalhes(d.detalhes) }
        setLoadingScore(false)
      }).catch(() => setLoadingScore(false))
    }
  }, [cliente.id])

  const fmt = d => new Date(d).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })
  const s = score !== null ? scoreColor(score) : null

  return (
    <div style={{ ...st.card, ...(s ? { borderColor: s.color + '44' } : {}) }}>
      <div style={st.cardHeader}>
        <Avatar nome={cliente.nome} />
        <div style={st.cardInfo}>
          <div style={st.cardNome}>{cliente.nome}</div>
          <div style={st.cardSeg}>{cliente.segmentos?.nome || '—'}</div>
        </div>
        <div style={st.cardRight}>
          <Badge status={cliente.status || 'ativo'} />
          <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
            <button onClick={() => onAddInteracao(cliente)} style={st.btnInteracao}>+ Log</button>
            <button onClick={() => onVerHistorico(cliente)} style={st.btnHistorico}>📊 Histórico</button>
            <button onClick={() => onEditar(cliente)} style={st.btnEditar}>Editar</button>
          </div>
          {cliente.onboarding_token && (
            <button onClick={() => { navigator.clipboard.writeText(`https://app.castroai.com.br/onboarding/${cliente.onboarding_token}`); alert('Link copiado!') }}
              style={{ fontSize: '10px', padding: '3px 8px', border: '0.5px solid var(--border2)', borderRadius: 'var(--radius-md)', background: 'none', color: 'var(--hint)', cursor: 'pointer', marginTop: '2px' }}>
              🔗 Copiar link onboarding
            </button>
          )}
        </div>
      </div>

      <div style={st.cardMetrics}>
        <div style={st.cardMetric}>
          <div style={st.cardMetricLabel}>MRR</div>
          <div style={{ ...st.cardMetricVal, color: 'var(--copper)' }}>R$ {(cliente.valor_contrato||0).toLocaleString('pt-BR',{minimumFractionDigits:2})}</div>
        </div>
        <div style={st.cardMetric}>
          <div style={st.cardMetricLabel}>Vencimento</div>
          <div style={st.cardMetricVal}>Dia {cliente.vencimento_dia || '—'}</div>
        </div>
        <div style={st.cardMetric}>
          <div style={st.cardMetricLabel}>Plataformas</div>
          <div style={st.cardMetricVal}>{(cliente.plataformas||[]).join(', ')||'—'}</div>
        </div>
      </div>

      <div style={st.cardDivider} />

      {loadingScore && <div style={{ fontSize: '11px', color: 'var(--hint)', marginBottom: '10px' }}>Calculando score...</div>}
      {!loadingScore && score !== null && <ScoreIndicador score={score} detalhes={scoreDetalhes} />}

      {(cliente.objetivo || cliente.publico_ideal || cliente.resumo_negocio) && (
        <div style={{ marginBottom: '12px' }}>
          {cliente.objetivo && <div style={st.cardPerfilItem}><div style={st.cardPerfilLabel}>🎯 Objetivo</div><div style={st.cardPerfilTexto}>{cliente.objetivo}</div></div>}
          {cliente.publico_ideal && <div style={st.cardPerfilItem}><div style={st.cardPerfilLabel}>👥 Público ideal</div><div style={st.cardPerfilTexto}>{cliente.publico_ideal}</div></div>}
          {cliente.resumo_negocio && <div style={st.cardPerfilItem}><div style={st.cardPerfilLabel}>🏢 Negócio</div><div style={st.cardPerfilTexto}>{cliente.resumo_negocio}</div></div>}
          <div style={st.cardDivider} />
        </div>
      )}

      <div style={st.interacoesSection}>
        <div style={st.interacoesTitle}>Últimas interações</div>
        {loadingInt && <div style={st.interacaoVazia}>Carregando...</div>}
        {!loadingInt && interacoes.length === 0 && <div style={st.interacaoVazia}>Nenhuma interação registrada</div>}
        {interacoes.map(i => (
          <div key={i.id} style={st.interacaoItem}>
            <div style={st.interacaoTop}><TipoBadge tipo={i.tipo} /><span style={st.interacaoData}>{fmt(i.criado_em)}</span></div>
            <div style={st.interacaoDesc}>{i.descricao}</div>
          </div>
        ))}
      </div>
    </div>
  )
}

export default function Clientes() {
  const [clientes, setClientes] = useState([])
  const [loading, setLoading] = useState(true)
  const [segmentos, setSegmentos] = useState([])
  const [filtro, setFiltro] = useState('todos')
  const [modal, setModal] = useState(false)
  const [modalInt, setModalInt] = useState(false)
  const [modalHistorico, setModalHistorico] = useState(false)
  const [clienteInt, setClienteInt] = useState(null)
  const [clienteHistorico, setClienteHistorico] = useState(null)
  const [historicoFin, setHistoricoFin] = useState([])
  const [loadingHistorico, setLoadingHistorico] = useState(false)
  const [editando, setEditando] = useState(null)
  const [form, setForm] = useState(formVazio)
  const [formInt, setFormInt] = useState({ tipo: 'nota', descricao: '' })
  const [salvando, setSalvando] = useState(false)
  const [salvandoInt, setSalvandoInt] = useState(false)
  const [gerandoIA, setGerandoIA] = useState(false)
  const [mostrarInativos, setMostrarInativos] = useState(false)
  const [refreshInt, setRefreshInt] = useState(0)

  useEffect(() => {
    async function init() {
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) return
      fetchClientes(); fetchSegmentos()
    }
    init()
  }, [])

  async function fetchClientes() {
    const { data } = await supabase.from('clientes').select('*, segmentos(nome), onboarding_token, onboarding_completo').order('nome')
    setClientes(data || []); setLoading(false)
  }
  async function fetchSegmentos() {
    const { data } = await supabase.from('segmentos').select('*').order('nome')
    setSegmentos(data || [])
  }

  function abrirNovo() { setEditando(null); setForm(formVazio); setModal(true) }
  function abrirEditar(c) {
    setEditando(c)
    setForm({ nome: c.nome||'', segmento_id: c.segmento_id||'', valor_contrato: c.valor_contrato||'', status: c.status||'ativo', plataformas: c.plataformas||[], conta_id: c.conta_id||'', vencimento_dia: c.vencimento_dia||'', objetivo: c.objetivo||'', publico_ideal: c.publico_ideal||'', resumo_negocio: c.resumo_negocio||'' })
    setModal(true)
  }
  function abrirInteracao(c) { setClienteInt(c); setFormInt({ tipo: 'nota', descricao: '' }); setModalInt(true) }
  async function abrirHistorico(c) {
    setClienteHistorico(c); setModalHistorico(true); setLoadingHistorico(true)
    const { data } = await supabase.from('financeiro').select('*').eq('cliente_id', c.id).order('ano', { ascending: false }).order('mes', { ascending: false }).limit(12)
    setHistoricoFin(data || []); setLoadingHistorico(false)
  }

  async function gerarComIA() {
    if (!form.nome) return
    setGerandoIA(true)
    try {
      const segNome = segmentos.find(s => s.id === form.segmento_id)?.nome || ''
      const res = await fetch('https://relatorios.castroai.com.br/perfil-cliente', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nome: form.nome, segmento: segNome, plataformas: form.plataformas, valor_contrato: form.valor_contrato })
      })
      const data = await res.json()
      if (data.objetivo) setForm(f => ({ ...f, objetivo: data.objetivo, publico_ideal: data.publico_ideal, resumo_negocio: data.resumo_negocio }))
    } catch(e) { console.error(e) }
    setGerandoIA(false)
  }

  async function salvarInteracao(e) {
    e.preventDefault()
    if (!formInt.descricao.trim()) return
    setSalvandoInt(true)
    await supabase.from('interacoes').insert({ cliente_id: clienteInt.id, tipo: formInt.tipo, descricao: formInt.descricao.trim() })
    setSalvandoInt(false); setModalInt(false); setRefreshInt(r => r + 1)
  }

  async function salvar(e) {
    e.preventDefault(); setSalvando(true)
    const onboarding_token = crypto.randomUUID().replace(/-/g, '')
    const payload = { nome: form.nome, segmento_id: form.segmento_id||null, valor_contrato: parseFloat(form.valor_contrato)||0, status: form.status, plataformas: form.plataformas, conta_id: form.conta_id, vencimento_dia: parseInt(form.vencimento_dia)||null, objetivo: form.objetivo||null, publico_ideal: form.publico_ideal||null, resumo_negocio: form.resumo_negocio||null }
    if (editando) {
      await supabase.from('clientes').update(payload).eq('id', editando.id)
      if (form.conta_id !== editando.conta_id) await supabase.from('integracoes').update({ account_id: form.conta_id }).eq('cliente_id', editando.id)
    } else {
      const { data } = await supabase.from('clientes').insert({ ...payload, onboarding_token }).select().single()
      if (data) await supabase.from('integracoes').insert({ plataforma: 'meta', account_id: form.conta_id, cliente_id: data.id, access_token: TOKEN })
    }
    await fetchClientes(); setModal(false); setSalvando(false)
  }

  async function arquivar() {
    if (!editando || !confirm(`Arquivar ${editando.nome}?`)) return
    await supabase.from('clientes').update({ status: 'inativo' }).eq('id', editando.id)
    await fetchClientes(); setModal(false)
  }

  function togglePlataforma(p) {
    setForm(f => ({ ...f, plataformas: f.plataformas.includes(p) ? f.plataformas.filter(x => x !== p) : [...f.plataformas, p] }))
  }

  const ativos = clientes.filter(c => c.status === 'ativo')
  const inativos = clientes.filter(c => c.status === 'inativo')
  const lista = (mostrarInativos ? inativos : ativos).filter(c => filtro === 'todos' ? true : c.segmentos?.nome === filtro)
  const mrr = ativos.reduce((acc, c) => acc + (c.valor_contrato||0), 0)

  if (loading) return <div style={st.loading}>Carregando clientes...</div>

  return (
    <div>
      <div style={st.header}>
        <div>
          <h1 style={st.title}>Clientes ativos</h1>
          <p style={st.sub}>MRR · <span style={{ color: 'var(--copper)' }}>R$ {mrr.toLocaleString('pt-BR',{minimumFractionDigits:2})}</span></p>
        </div>
        <div style={st.ctrl}>
          <select value={filtro} onChange={e => setFiltro(e.target.value)} style={st.select}>
            <option value="todos">Todos os segmentos</option>
            {segmentos.map(s => <option key={s.id} value={s.nome}>{s.nome}</option>)}
          </select>
          <button onClick={() => setMostrarInativos(!mostrarInativos)} style={{ ...st.btnSecundario, ...(mostrarInativos ? st.btnSecundarioAtivo : {}) }}>
            {mostrarInativos ? 'Ver ativos' : `Inativos (${inativos.length})`}
          </button>
          <button onClick={abrirNovo} style={st.btnAdd}>+ Novo cliente</button>
        </div>
      </div>

      <div style={st.grid}>
        {lista.length === 0 && <p style={st.empty}>Nenhum cliente encontrado.</p>}
        {lista.map(c => <CardCliente key={`${c.id}-${refreshInt}`} cliente={c} onEditar={abrirEditar} onAddInteracao={abrirInteracao} onVerHistorico={abrirHistorico} />)}
      </div>

      {modalHistorico && (
        <div style={st.overlay}>
          <div style={{ ...st.modal, maxWidth: '520px' }}>
            <div style={st.modalHead}>
              <h2 style={st.modalTitle}>Histórico financeiro — {clienteHistorico?.nome}</h2>
              <button onClick={() => setModalHistorico(false)} style={st.closeBtn}>✕</button>
            </div>
            {loadingHistorico && <div style={st.loading}>Carregando...</div>}
            {!loadingHistorico && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                  <div style={{ fontSize: '12px', color: 'var(--muted)' }}>{historicoFin.length} registros</div>
                  <div style={{ fontSize: '12px', color: 'var(--copper)', fontWeight: '500' }}>
                    Total pago: R$ {historicoFin.filter(r => r.status === 'pago').reduce((a, r) => a + r.valor, 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                  </div>
                </div>
                {historicoFin.length === 0 && <div style={st.empty}>Nenhum registro financeiro encontrado.</div>}
                {historicoFin.map(r => {
                  const s = statusFinMap[r.status] || statusFinMap.pendente
                  return (
                    <div key={r.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 12px', background: 'var(--surface2)', borderRadius: 'var(--radius-md)' }}>
                      <div style={{ fontSize: '13px', fontWeight: '500', color: 'var(--text)', minWidth: '70px' }}>{meses[r.mes-1]}/{r.ano}</div>
                      <span style={{ fontSize: '10px', padding: '2px 8px', borderRadius: '20px', fontWeight: '500', color: s.color, background: s.bg }}>{s.label}</span>
                      <div style={{ fontSize: '13px', fontWeight: '500', color: 'var(--text)' }}>R$ {r.valor.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</div>
                      <div style={{ fontSize: '11px', color: 'var(--hint)', minWidth: '100px', textAlign: 'right' }}>
                        {r.pago_em ? `Pago em ${new Date(r.pago_em).toLocaleDateString('pt-BR')}` : r.vencimento ? `Vence ${new Date(r.vencimento).toLocaleDateString('pt-BR')}` : '—'}
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {modalInt && (
        <div style={st.overlay}>
          <div style={{ ...st.modal, maxWidth: '420px' }}>
            <div style={st.modalHead}>
              <h2 style={st.modalTitle}>Nova interação — {clienteInt?.nome}</h2>
              <button onClick={() => setModalInt(false)} style={st.closeBtn}>✕</button>
            </div>
            <form onSubmit={salvarInteracao} style={st.form}>
              <div style={st.field}>
                <label style={st.label}>Tipo</label>
                <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                  {tiposInteracao.map(t => (
                    <button key={t.id} type="button" onClick={() => setFormInt(f => ({ ...f, tipo: t.id }))}
                      style={{ ...st.platBtn, ...(formInt.tipo === t.id ? { borderColor: t.color, color: t.color, background: 'var(--surface2)' } : {}) }}>
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>
              <div style={st.field}>
                <label style={st.label}>Descrição</label>
                <textarea style={{ ...st.input, minHeight: '100px', resize: 'vertical' }} value={formInt.descricao} onChange={e => setFormInt(f => ({ ...f, descricao: e.target.value }))} placeholder="Descreva o que aconteceu..." required autoFocus />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <button type="submit" disabled={salvandoInt} style={st.btnSalvar}>{salvandoInt ? 'Salvando...' : 'Salvar interação'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {modal && (
        <div style={st.overlay}>
          <div style={st.modal}>
            <div style={st.modalHead}>
              <h2 style={st.modalTitle}>{editando ? 'Editar cliente' : 'Novo cliente'}</h2>
              <button onClick={() => setModal(false)} style={st.closeBtn}>✕</button>
            </div>
            <form onSubmit={salvar} style={st.form}>
              <div style={st.grid2}>
                <div style={st.field}><label style={st.label}>Nome do cliente</label><input style={st.input} value={form.nome} onChange={e => setForm({...form,nome:e.target.value})} required /></div>
                <div style={st.field}><label style={st.label}>Segmento</label>
                  <select style={st.input} value={form.segmento_id} onChange={e => setForm({...form,segmento_id:e.target.value})}>
                    <option value="">Selecione</option>
                    {segmentos.map(s => <option key={s.id} value={s.id}>{s.nome}</option>)}
                  </select>
                </div>
                <div style={st.field}><label style={st.label}>Valor do contrato (R$)</label><input style={st.input} type="number" value={form.valor_contrato} onChange={e => setForm({...form,valor_contrato:e.target.value})} /></div>
                <div style={st.field}><label style={st.label}>Dia de vencimento</label><input style={st.input} type="number" min="1" max="31" value={form.vencimento_dia} onChange={e => setForm({...form,vencimento_dia:e.target.value})} /></div>
                <div style={st.field}><label style={st.label}>Account ID Meta</label><input style={st.input} value={form.conta_id} onChange={e => setForm({...form,conta_id:e.target.value})} /></div>
                <div style={st.field}><label style={st.label}>Status</label>
                  <select style={st.input} value={form.status} onChange={e => setForm({...form,status:e.target.value})}>
                    <option value="ativo">Ativo</option>
                    <option value="inativo">Inativo</option>
                    <option value="pendente">Em verificação</option>
                  </select>
                </div>
              </div>
              <div style={st.field}>
                <label style={st.label}>Plataformas</label>
                <div style={st.plataformas}>
                  {plataformasOpcoes.map(p => (
                    <button key={p} type="button" onClick={() => togglePlataforma(p)} style={{ ...st.platBtn, ...(form.plataformas.includes(p) ? st.platBtnAtivo : {}) }}>{p}</button>
                  ))}
                </div>
              </div>
              <div style={st.perfilSection}>
                <div style={st.perfilHeader}>
                  <span style={st.perfilTitle}>Perfil estratégico</span>
                  <button type="button" onClick={gerarComIA} disabled={gerandoIA||!form.nome} style={st.btnIA}>{gerandoIA ? '⟳ Gerando...' : '✨ Gerar com IA'}</button>
                </div>
                <div style={st.field}><label style={st.label}>🎯 Objetivo principal</label><input style={st.input} value={form.objetivo} onChange={e => setForm({...form,objetivo:e.target.value})} placeholder="Ex: Gerar leads qualificados" /></div>
                <div style={st.field}><label style={st.label}>👥 Público ideal</label><input style={st.input} value={form.publico_ideal} onChange={e => setForm({...form,publico_ideal:e.target.value})} placeholder="Ex: Mulheres 25-45 interessadas em estética" /></div>
                <div style={st.field}><label style={st.label}>🏢 Resumo do negócio</label><textarea style={{ ...st.input, minHeight: '70px', resize: 'vertical' }} value={form.resumo_negocio} onChange={e => setForm({...form,resumo_negocio:e.target.value})} placeholder="Ex: Clínica de estética especializada..." /></div>
              </div>
              <div style={st.modalFooter}>
                {editando && <button type="button" onClick={arquivar} style={st.btnArquivar}>Arquivar cliente</button>}
                <button type="submit" disabled={salvando} style={st.btnSalvar}>{salvando ? 'Salvando...' : editando ? 'Salvar alterações' : 'Adicionar cliente'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

const st = {
  loading: { color: 'var(--muted)', fontSize: '13px', padding: '2rem' },
  header: { display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '10px' },
  title: { fontSize: '16px', fontWeight: '500', color: 'var(--text)', marginBottom: '2px' },
  sub: { fontSize: '12px', color: 'var(--muted)' },
  ctrl: { display: 'flex', gap: '8px', alignItems: 'center' },
  select: { fontSize: '12px', padding: '6px 10px', border: '0.5px solid var(--border2)', borderRadius: 'var(--radius-md)', background: 'var(--surface2)', color: 'var(--text)', cursor: 'pointer' },
  btnAdd: { background: 'var(--copper)', color: '#1a0e00', border: 'none', borderRadius: 'var(--radius-md)', padding: '7px 14px', fontSize: '12px', fontWeight: '600', cursor: 'pointer' },
  btnSecundario: { background: 'var(--surface2)', color: 'var(--muted)', border: '0.5px solid var(--border2)', borderRadius: 'var(--radius-md)', padding: '7px 12px', fontSize: '12px', cursor: 'pointer' },
  btnSecundarioAtivo: { color: 'var(--copper)', borderColor: 'var(--copper-dim)', background: 'var(--copper-bg)' },
  grid: { display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '12px' },
  card: { background: 'var(--surface)', border: '0.5px solid var(--border)', borderRadius: 'var(--radius-lg)', padding: '1.25rem', transition: 'border-color .3s' },
  cardHeader: { display: 'flex', alignItems: 'flex-start', gap: '12px', marginBottom: '12px' },
  avatar: { width: '42px', height: '42px', borderRadius: '50%', background: 'var(--copper-bg)', color: 'var(--copper)', border: '0.5px solid var(--copper-dim)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '13px', fontWeight: '600', flexShrink: 0 },
  cardInfo: { flex: 1, minWidth: 0 },
  cardNome: { fontSize: '14px', fontWeight: '500', color: 'var(--text)', marginBottom: '2px' },
  cardSeg: { fontSize: '11px', color: 'var(--muted)' },
  cardRight: { display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '6px' },
  badge: { display: 'inline-block', padding: '2px 8px', borderRadius: '20px', fontSize: '10px', fontWeight: '500', whiteSpace: 'nowrap' },
  btnEditar: { fontSize: '11px', padding: '4px 10px', border: '0.5px solid var(--border2)', borderRadius: 'var(--radius-md)', background: 'none', color: 'var(--muted)', cursor: 'pointer' },
  btnInteracao: { fontSize: '11px', padding: '4px 10px', border: '0.5px solid var(--copper-dim)', borderRadius: 'var(--radius-md)', background: 'var(--copper-bg)', color: 'var(--copper)', cursor: 'pointer', fontWeight: '500' },
  btnHistorico: { fontSize: '11px', padding: '4px 10px', border: '0.5px solid var(--border2)', borderRadius: 'var(--radius-md)', background: 'none', color: 'var(--muted)', cursor: 'pointer' },
  cardMetrics: { display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px', marginBottom: '12px' },
  cardMetric: { background: 'var(--surface2)', borderRadius: 'var(--radius-sm)', padding: '8px 10px' },
  cardMetricLabel: { fontSize: '9px', color: 'var(--hint)', textTransform: 'uppercase', letterSpacing: '0.4px', marginBottom: '3px' },
  cardMetricVal: { fontSize: '12px', fontWeight: '500', color: 'var(--text)' },
  cardDivider: { height: '0.5px', background: 'var(--border)', marginBottom: '12px' },
  cardPerfilItem: { marginBottom: '8px' },
  cardPerfilLabel: { fontSize: '10px', color: 'var(--hint)', fontWeight: '500', marginBottom: '2px' },
  cardPerfilTexto: { fontSize: '12px', color: 'var(--text)', lineHeight: '1.5' },
  interacoesSection: { display: 'flex', flexDirection: 'column', gap: '6px' },
  interacoesTitle: { fontSize: '10px', color: 'var(--hint)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '4px' },
  interacaoItem: { background: 'var(--surface2)', borderRadius: 'var(--radius-sm)', padding: '8px 10px' },
  interacaoTop: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '3px' },
  interacaoData: { fontSize: '10px', color: 'var(--hint)' },
  interacaoDesc: { fontSize: '12px', color: 'var(--text)', lineHeight: '1.4' },
  interacaoVazia: { fontSize: '11px', color: 'var(--hint)', fontStyle: 'italic', textAlign: 'center', padding: '8px 0' },
  empty: { padding: '2rem', color: 'var(--muted)', fontSize: '13px', textAlign: 'center', gridColumn: 'span 2' },
  overlay: { position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100 },
  modal: { background: 'var(--surface)', border: '0.5px solid var(--border)', borderRadius: 'var(--radius-lg)', padding: '1.5rem', width: '100%', maxWidth: '580px', maxHeight: '90vh', overflowY: 'auto' },
  modalHead: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem' },
  modalTitle: { fontSize: '15px', fontWeight: '500', color: 'var(--text)' },
  closeBtn: { background: 'none', border: 'none', color: 'var(--muted)', fontSize: '16px', cursor: 'pointer' },
  form: { display: 'flex', flexDirection: 'column', gap: '1rem' },
  grid2: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' },
  field: { display: 'flex', flexDirection: 'column', gap: '6px' },
  label: { fontSize: '11px', color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '0.5px' },
  input: { background: 'var(--surface2)', border: '0.5px solid var(--border2)', borderRadius: 'var(--radius-md)', padding: '9px 12px', color: 'var(--text)', fontSize: '13px', outline: 'none', fontFamily: 'inherit' },
  plataformas: { display: 'flex', gap: '6px', flexWrap: 'wrap' },
  platBtn: { fontSize: '12px', padding: '5px 12px', border: '0.5px solid var(--border2)', borderRadius: '20px', background: 'none', color: 'var(--muted)', cursor: 'pointer' },
  platBtnAtivo: { background: 'var(--copper-bg)', color: 'var(--copper)', borderColor: 'var(--copper-dim)' },
  perfilSection: { background: 'var(--surface2)', borderRadius: 'var(--radius-md)', padding: '1rem', display: 'flex', flexDirection: 'column', gap: '10px', border: '0.5px solid var(--border)' },
  perfilHeader: { display: 'flex', alignItems: 'center', justifyContent: 'space-between' },
  perfilTitle: { fontSize: '12px', fontWeight: '600', color: 'var(--text)' },
  btnIA: { background: 'var(--copper)', color: '#1a0e00', border: 'none', borderRadius: 'var(--radius-md)', padding: '5px 12px', fontSize: '11px', fontWeight: '600', cursor: 'pointer' },
  modalFooter: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '0.5rem' },
  btnArquivar: { fontSize: '12px', padding: '8px 14px', border: '0.5px solid var(--red)', borderRadius: 'var(--radius-md)', background: 'var(--red-bg)', color: 'var(--red)', cursor: 'pointer' },
  btnSalvar: { background: 'var(--copper)', color: '#1a0e00', border: 'none', borderRadius: 'var(--radius-md)', padding: '9px 20px', fontWeight: '600', fontSize: '13px', cursor: 'pointer' },
}
