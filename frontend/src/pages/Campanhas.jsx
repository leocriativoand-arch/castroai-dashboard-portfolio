import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

const TOKEN = 'YOUR_META_SYSTEM_USER_TOKEN'

const statusColor = {
  ACTIVE: { label: 'Ativa', color: 'var(--green)', bg: 'var(--green-bg)' },
  PAUSED: { label: 'Pausada', color: 'var(--amber)', bg: 'var(--amber-bg)' },
  ARCHIVED: { label: 'Arquivada', color: 'var(--hint)', bg: 'var(--surface2)' },
}

const periodos = [
  { label: 'Hoje', value: 'today' },
  { label: 'Ontem', value: 'yesterday' },
  { label: '7 dias', value: 'last_7d' },
  { label: '14 dias', value: 'last_14d' },
  { label: '30 dias', value: 'last_30d' },
  { label: 'Este mês', value: 'this_month' },
  { label: 'Mês passado', value: 'last_month' },
]

const metricas = [
  { id: 'impressions', label: 'Impressões', format: v => parseInt(v).toLocaleString('pt-BR'), color: 'var(--blue)' },
  { id: 'clicks', label: 'Cliques', format: v => parseInt(v).toLocaleString('pt-BR'), color: 'var(--green)' },
  { id: 'spend', label: 'Investido', format: v => `R$ ${parseFloat(v).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`, color: 'var(--copper)' },
  { id: 'ctr', label: 'CTR', format: v => `${parseFloat(v).toFixed(2)}%`, color: 'var(--amber)' },
  { id: 'cpc', label: 'CPC', format: v => `R$ ${parseFloat(v).toFixed(2)}`, color: 'var(--red)' },
]

function periodoParaDateRange(p) {
  const hoje = new Date()
  const fmt = d => d.toISOString().split('T')[0]
  if (p === 'today') return { since: fmt(hoje), until: fmt(hoje) }
  if (p === 'yesterday') { const d = new Date(hoje); d.setDate(d.getDate() - 1); return { since: fmt(d), until: fmt(d) } }
  if (p === 'last_7d') { const d = new Date(hoje); d.setDate(d.getDate() - 7); return { since: fmt(d), until: fmt(hoje) } }
  if (p === 'last_14d') { const d = new Date(hoje); d.setDate(d.getDate() - 14); return { since: fmt(d), until: fmt(hoje) } }
  if (p === 'last_30d') { const d = new Date(hoje); d.setDate(d.getDate() - 30); return { since: fmt(d), until: fmt(hoje) } }
  if (p === 'this_month') { const d = new Date(hoje.getFullYear(), hoje.getMonth(), 1); return { since: fmt(d), until: fmt(hoje) } }
  if (p === 'last_month') { const ini = new Date(hoje.getFullYear(), hoje.getMonth() - 1, 1); const fim = new Date(hoje.getFullYear(), hoje.getMonth(), 0); return { since: fmt(ini), until: fmt(fim) } }
  const d = new Date(hoje); d.setDate(d.getDate() - 30); return { since: fmt(d), until: fmt(new Date()) }
}

function Badge({ status }) {
  const s = statusColor[status] || statusColor.PAUSED
  return <span style={{ ...st.badge, color: s.color, background: s.bg }}>{s.label}</span>
}

function BarraHorizontal({ valor, max, color = 'var(--copper)' }) {
  const pct = max > 0 ? (valor / max) * 100 : 0
  return (
    <div style={{ background: 'var(--surface2)', borderRadius: '4px', height: '6px', overflow: 'hidden' }}>
      <div style={{ width: `${pct}%`, height: '100%', background: color, borderRadius: '4px', transition: 'width .3s' }} />
    </div>
  )
}

function GraficoPizza({ dados }) {
  if (!dados || dados.length === 0) return null
  const total = dados.reduce((a, d) => a + d.valor, 0)
  if (total === 0) return null
  const cores = ['var(--copper)', 'var(--green)', 'var(--blue)', 'var(--amber)', 'var(--red)', '#8b5cf6', '#ec4899']
  let angulo = -90
  const raio = 60, cx = 80, cy = 80
  const fatias = dados.map((d, i) => {
    const pct = d.valor / total
    const ang = pct * 360
    const rad1 = (angulo * Math.PI) / 180
    const rad2 = ((angulo + ang) * Math.PI) / 180
    const x1 = cx + raio * Math.cos(rad1), y1 = cy + raio * Math.sin(rad1)
    const x2 = cx + raio * Math.cos(rad2), y2 = cy + raio * Math.sin(rad2)
    const largeArc = ang > 180 ? 1 : 0
    const path = `M${cx},${cy} L${x1},${y1} A${raio},${raio} 0 ${largeArc},1 ${x2},${y2} Z`
    const item = { ...d, path, color: cores[i % cores.length], pct: Math.round(pct * 100) }
    angulo += ang
    return item
  })
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
      <svg width="160" height="160" viewBox="0 0 160 160">
        {fatias.map((f, i) => <path key={i} d={f.path} fill={f.color} stroke="var(--surface)" strokeWidth="2" />)}
      </svg>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', flex: 1 }}>
        {fatias.map((f, i) => (
          <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <div style={{ width: '8px', height: '8px', borderRadius: '2px', background: f.color, flexShrink: 0 }} />
            <div style={{ flex: 1, fontSize: '11px', color: 'var(--muted)', overflow: 'hidden', textOverflow: 'ellipsis' }}>{f.label}</div>
            <div style={{ fontSize: '11px', fontWeight: '500', color: 'var(--text)' }}>{f.pct}%</div>
          </div>
        ))}
      </div>
    </div>
  )
}

function GraficoHorarios({ dados }) {
  if (!dados || dados.length === 0) return <div style={st.semDados}>Sem dados de horário</div>
  const max = Math.max(...dados.map(d => parseInt(d.impressions || 0)))
  const pico = dados.reduce((a, b) => parseInt(a.impressions) > parseInt(b.impressions) ? a : b)
  return (
    <div>
      <div style={{ fontSize: '11px', color: 'var(--copper)', marginBottom: '10px', fontWeight: '500' }}>
        Pico: {pico.hourly_stats_aggregated_by_advertiser_time_zone?.split(':')[0]}h — {parseInt(pico.impressions).toLocaleString('pt-BR')} impressões
      </div>
      <div style={{ display: 'flex', alignItems: 'flex-end', gap: '3px', height: '60px' }}>
        {dados.map((d, i) => {
          const h = parseInt(d.impressions || 0)
          const altura = max > 0 ? Math.max(4, (h / max) * 60) : 4
          const hora = d.hourly_stats_aggregated_by_advertiser_time_zone?.split(':')[0]
          const isPico = h === max
          return (
            <div key={i} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center' }}
              title={`${hora}h: ${h.toLocaleString('pt-BR')} impressões`}>
              <div style={{ width: '100%', height: `${altura}px`, background: isPico ? 'var(--copper)' : 'var(--border2)', borderRadius: '2px 2px 0 0' }} />
            </div>
          )
        })}
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '4px' }}>
        <span style={{ fontSize: '9px', color: 'var(--hint)' }}>00h</span>
        <span style={{ fontSize: '9px', color: 'var(--hint)' }}>12h</span>
        <span style={{ fontSize: '9px', color: 'var(--hint)' }}>23h</span>
      </div>
    </div>
  )
}

function GraficoLinhaInterativo({ dados, metricaId, color }) {
  const [tooltip, setTooltip] = useState(null)
  if (!dados || dados.length === 0) return <div style={st.semDados}>Sem dados no período</div>

  const vals = dados.map(d => parseFloat(d[metricaId] || 0))
  const max = Math.max(...vals)
  const min = Math.min(...vals)
  const w = 600, h = 120, padX = 8, padY = 8

  const pts = vals.map((v, i) => {
    const x = padX + (i / Math.max(vals.length - 1, 1)) * (w - padX * 2)
    const y = max === min ? h / 2 : padY + ((max - v) / (max - min)) * (h - padY * 2)
    return { x, y, v, date: dados[i]?.date_start }
  })

  const polyline = pts.map(p => `${p.x},${p.y}`).join(' ')
  const area = `${padX},${h} ${pts.map(p => `${p.x},${p.y}`).join(' ')} ${w - padX},${h}`

  const metrica = metricas.find(m => m.id === metricaId)

  return (
    <div style={{ position: 'relative' }}>
      <svg
        width="100%"
        viewBox={`0 0 ${w} ${h}`}
        preserveAspectRatio="none"
        style={{ height: '120px', cursor: 'crosshair' }}
        onMouseLeave={() => setTooltip(null)}
        onMouseMove={e => {
          const rect = e.currentTarget.getBoundingClientRect()
          const xPct = (e.clientX - rect.left) / rect.width
          const idx = Math.min(Math.round(xPct * (pts.length - 1)), pts.length - 1)
          if (idx >= 0 && pts[idx]) setTooltip({ ...pts[idx], idx, x: e.clientX - rect.left, y: e.clientY - rect.top })
        }}
      >
        <defs>
          <linearGradient id={`grad-${metricaId}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.25" />
            <stop offset="100%" stopColor={color} stopOpacity="0" />
          </linearGradient>
        </defs>
        <polygon points={area} fill={`url(#grad-${metricaId})`} />
        <polyline points={polyline} fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        {tooltip && (
          <>
            <line x1={pts[tooltip.idx]?.x} y1={padY} x2={pts[tooltip.idx]?.x} y2={h} stroke={color} strokeWidth="1" strokeDasharray="4,4" opacity="0.6" />
            <circle cx={pts[tooltip.idx]?.x} cy={pts[tooltip.idx]?.y} r="5" fill={color} stroke="var(--surface)" strokeWidth="2" />
          </>
        )}
      </svg>
      {tooltip && (
        <div style={{
          position: 'absolute', top: '8px', left: '50%', transform: 'translateX(-50%)',
          background: 'var(--surface2)', border: `0.5px solid ${color}`, borderRadius: 'var(--radius-md)',
          padding: '6px 12px', pointerEvents: 'none', zIndex: 10, whiteSpace: 'nowrap'
        }}>
          <div style={{ fontSize: '10px', color: 'var(--hint)', marginBottom: '2px' }}>{tooltip.date}</div>
          <div style={{ fontSize: '14px', fontWeight: '600', color }}>{metrica?.format(tooltip.v)}</div>
        </div>
      )}
      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '4px' }}>
        {dados.length > 0 && <span style={{ fontSize: '10px', color: 'var(--hint)' }}>{dados[0]?.date_start}</span>}
        {dados.length > 0 && <span style={{ fontSize: '10px', color: 'var(--hint)' }}>{dados[dados.length - 1]?.date_start}</span>}
      </div>
    </div>
  )
}

export default function Campanhas() {
  const [clientes, setClientes] = useState([])
  const [clienteSel, setClienteSel] = useState(null)
  const [campanhas, setCampanhas] = useState([])
  const [criativos, setCriativos] = useState([])
  const [horarios, setHorarios] = useState([])
  const [diario, setDiario] = useState([])
  const [publico, setPublico] = useState([])
  const [dispositivos, setDispositivos] = useState([])
  const [actions, setActions] = useState([])
  const [loading, setLoading] = useState(false)
  const [loadingClientes, setLoadingClientes] = useState(true)
  const [filtroStatus, setFiltroStatus] = useState('TODAS')
  const [periodo, setPeriodo] = useState('this_month')
  const [abaBI, setAbaBI] = useState('overview')
  const [metricaSel, setMetricaSel] = useState('impressions')
  const [sugestao, setSugestao] = useState(null)
  const [saldo, setSaldo] = useState(null)
  const [loadingSugestao, setLoadingSugestao] = useState(false)

  useEffect(() => {
    async function init() {
      const { data } = await supabase.from('clientes').select('id, nome, conta_id, status').eq('status', 'ativo').order('nome')
      setClientes(data || [])
      setLoadingClientes(false)
      if (data?.length > 0) { setClienteSel(data[0]); fetchTudo(data[0].conta_id, 'this_month') }
    }
    init()
  }, [])

  async function fetchTudo(accountId, p) {
    setLoading(true)
    setCampanhas([]); setCriativos([]); setHorarios([]); setDiario([]); setPublico([]); setDispositivos([]); setSugestao(null); setSaldo(null)
    const { since, until } = periodoParaDateRange(p)
    try {
      const params = new URLSearchParams({
        fields: `name,status,objective,insights.time_range({"since":"${since}","until":"${until}"}){impressions,clicks,spend,ctr,cpc,cpm,reach,frequency}`,
        limit: '50', access_token: TOKEN
      })
      const res = await fetch(`https://graph.facebook.com/v19.0/act_${accountId}/campaigns?${params}`)
      const data = await res.json()

      const pDaily = new URLSearchParams({
        fields: `insights.time_range({"since":"${since}","until":"${until}"}).time_increment(1){impressions,clicks,spend,date_start}`,
        limit: '10', access_token: TOKEN
      })
      const dailyRes = await fetch(`https://graph.facebook.com/v19.0/act_${accountId}/campaigns?${pDaily}`)
      const dailyData = await dailyRes.json()
      const allDaily = {}
      ;(dailyData.data || []).forEach(c => {
        ;(c.insights?.data || []).forEach(d => {
          if (!allDaily[d.date_start]) allDaily[d.date_start] = { impressions: 0, clicks: 0, spend: 0, date_start: d.date_start }
          allDaily[d.date_start].impressions += parseInt(d.impressions || 0)
          allDaily[d.date_start].clicks += parseInt(d.clicks || 0)
          allDaily[d.date_start].spend += parseFloat(d.spend || 0)
        })
      })
      const diarioOrdenado = Object.values(allDaily).sort((a, b) => a.date_start.localeCompare(b.date_start))
      const diarioComCalc = diarioOrdenado.map(d => ({
        ...d,
        ctr: d.impressions > 0 ? (d.clicks / d.impressions) * 100 : 0,
        cpc: d.clicks > 0 ? d.spend / d.clicks : 0,
      }))
      setDiario(diarioComCalc)

      const hParams = new URLSearchParams({
        fields: 'impressions,clicks,spend',
        breakdowns: 'hourly_stats_aggregated_by_advertiser_time_zone',
        time_range: JSON.stringify({ since, until }),
        access_token: TOKEN
      })
      const hRes = await fetch(`https://graph.facebook.com/v19.0/act_${accountId}/insights?${hParams}`)
      const hData = await hRes.json()
      setHorarios(hData.data || [])

      const cParams = new URLSearchParams({
        fields: 'name,creative{thumbnail_url,image_url},insights{impressions,clicks,spend,ctr,cpc}',
        limit: '12', access_token: TOKEN
      })
      const cRes = await fetch(`https://graph.facebook.com/v19.0/act_${accountId}/ads?${cParams}`)
      const cData = await cRes.json()
      setCriativos(cData.data || [])

      const pubParams = new URLSearchParams({
        fields: 'impressions,clicks,spend',
        breakdowns: 'age,gender',
        time_range: JSON.stringify({ since, until }),
        access_token: TOKEN
      })
      const pubRes = await fetch(`https://graph.facebook.com/v19.0/act_${accountId}/insights?${pubParams}`)
      const pubData = await pubRes.json()
      setPublico(pubData.data || [])

      const dispParams = new URLSearchParams({
        fields: 'impressions,clicks,spend',
        breakdowns: 'device_platform',
        time_range: JSON.stringify({ since, until }),
        access_token: TOKEN
      })
      const dispRes = await fetch(`https://graph.facebook.com/v19.0/act_${accountId}/insights?${dispParams}`)
      const dispData = await dispRes.json()
      setDispositivos(dispData.data || [])

      const actParams = new URLSearchParams({
        fields: 'actions',
        time_range: JSON.stringify({ since, until }),
        access_token: TOKEN
      })
      const actRes = await fetch(`https://graph.facebook.com/v19.0/act_${accountId}/insights?${actParams}`)
      const actData = await actRes.json()
      setActions(actData.data?.[0]?.actions || [])

      setCampanhas(data.data || [])

      // Saldo da conta
      const saldoRes = await fetch(`https://graph.facebook.com/v19.0/act_${accountId}?fields=balance,currency,amount_spent&access_token=${TOKEN}`)
      const saldoData = await saldoRes.json()
      if (saldoData.balance !== undefined) {
        setSaldo({
          balance: parseInt(saldoData.balance) / 100,
          spent: parseInt(saldoData.amount_spent) / 100,
          currency: saldoData.currency || 'BRL'
        })
      }
    } catch(e) { console.error(e) }
    setLoading(false)
  }

  async function gerarSugestao() {
    if (!clienteSel) return
    setLoadingSugestao(true)
    setSugestao(null)
    try {
      const res = await fetch('https://relatorios.castroai.com.br/sugestao', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          cliente: clienteSel.nome,
          conta_id: clienteSel.conta_id,
          token: TOKEN,
          periodo,
          campanhas: campanhas.slice(0, 5).map(c => ({
            nome: c.name, status: c.status, objetivo: c.objective,
            spend: c.insights?.data?.[0]?.spend,
            ctr: c.insights?.data?.[0]?.ctr,
            cpc: c.insights?.data?.[0]?.cpc,
          }))
        })
      })
      const data = await res.json()
      setSugestao(data.sugestao || data.erro || 'Erro ao gerar sugestão')
    } catch(e) { setSugestao('Erro ao conectar com o servidor') }
    setLoadingSugestao(false)
  }

  function selecionarCliente(c) { setClienteSel(c); fetchTudo(c.conta_id, periodo) }
  function selecionarPeriodo(p) { setPeriodo(p); if (clienteSel) fetchTudo(clienteSel.conta_id, p) }

  const filtradas = filtroStatus === 'TODAS' ? campanhas : campanhas.filter(c => c.status === filtroStatus)
  const comInsights = filtradas.filter(c => c.insights?.data?.[0])

  const totalGasto = comInsights.reduce((a, c) => a + parseFloat(c.insights.data[0].spend || 0), 0)
  const totalImpressoes = comInsights.reduce((a, c) => a + parseInt(c.insights.data[0].impressions || 0), 0)
  const totalCliques = comInsights.reduce((a, c) => a + parseInt(c.insights.data[0].clicks || 0), 0)
  const totalAlcance = comInsights.reduce((a, c) => a + parseInt(c.insights.data[0].reach || 0), 0)
  const ctrMedio = totalImpressoes > 0 ? ((totalCliques / totalImpressoes) * 100).toFixed(2) : '0.00'
  const cpcMedio = totalCliques > 0 ? (totalGasto / totalCliques).toFixed(2) : '0.00'

  const porObjetivo = Object.entries(
    comInsights.reduce((acc, c) => {
      const obj = c.objective?.replace('OUTCOME_', '') || 'OUTRO'
      acc[obj] = (acc[obj] || 0) + parseFloat(c.insights.data[0].spend || 0)
      return acc
    }, {})
  ).map(([label, valor]) => ({ label, valor })).sort((a, b) => b.valor - a.valor)

  const maxGasto = Math.max(...comInsights.map(c => parseFloat(c.insights?.data?.[0]?.spend || 0)))
  const maxSpendCriativo = Math.max(...criativos.map(c => parseFloat(c.insights?.data?.[0]?.spend || 0)))
  const metricaAtual = metricas.find(m => m.id === metricaSel)

  const kpis = [
    { id: 'impressions', label: 'Impressões', val: totalImpressoes.toLocaleString('pt-BR'), color: 'var(--blue)', sub: `Alcance: ${totalAlcance.toLocaleString('pt-BR')}` },
    { id: 'clicks', label: 'Cliques', val: totalCliques.toLocaleString('pt-BR'), color: 'var(--green)', sub: `CTR médio: ${ctrMedio}%` },
    { id: 'spend', label: 'Investido', val: `R$ ${totalGasto.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`, color: 'var(--copper)', sub: `${filtradas.filter(c=>c.status==='ACTIVE').length} ativas · ${filtradas.filter(c=>c.status==='PAUSED').length} pausadas` },
    { id: 'ctr', label: 'CTR', val: `${ctrMedio}%`, color: parseFloat(ctrMedio) > 1 ? 'var(--green)' : 'var(--amber)', sub: 'Taxa de clique' },
    { id: 'cpc', label: 'CPC', val: `R$ ${cpcMedio}`, color: parseFloat(cpcMedio) < 2 ? 'var(--green)' : parseFloat(cpcMedio) < 5 ? 'var(--amber)' : 'var(--red)', sub: 'Custo por clique' },
  ]

  if (loadingClientes) return <div style={st.loading}>Carregando...</div>

  return (
    <div>
      <div style={st.header}>
        <h1 style={st.title}>Campanhas</h1>
        <div style={st.ctrl}>
          <select value={clienteSel?.id || ''} onChange={e => { const c = clientes.find(c => c.id === e.target.value); if (c) selecionarCliente(c) }} style={st.select}>
            {clientes.map(c => <option key={c.id} value={c.id}>{c.nome}</option>)}
          </select>
          <select value={periodo} onChange={e => selecionarPeriodo(e.target.value)} style={st.select}>
            {periodos.map(p => <option key={p.value} value={p.value}>{p.label}</option>)}
          </select>
          <div style={st.filtros}>
            {['TODAS', 'ACTIVE', 'PAUSED'].map(f => (
              <button key={f} onClick={() => setFiltroStatus(f)} style={{ ...st.filtroBtn, ...(filtroStatus === f ? st.filtroBtnAtivo : {}) }}>
                {f === 'TODAS' ? 'Todas' : f === 'ACTIVE' ? 'Ativas' : 'Pausadas'}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div style={st.abas}>
        {[
          { id: 'overview', label: '📊 Overview' },
          { id: 'campanhas', label: '📋 Campanhas' },
          { id: 'horarios', label: '🕐 Horários' },
          { id: 'criativos', label: '🖼️ Criativos' },
          { id: 'publico', label: '👥 Público' },
        ].map(a => (
          <button key={a.id} onClick={() => setAbaBI(a.id)} style={{ ...st.abaBtn, ...(abaBI === a.id ? st.abaBtnAtivo : {}) }}>
            {a.label}
          </button>
        ))}
        <div style={{ marginLeft: 'auto' }}>
          <button onClick={gerarSugestao} disabled={loadingSugestao || loading} style={st.btnSugestao}>
            {loadingSugestao ? '⟳ Gerando...' : '✨ Sugerir campanhas'}
          </button>
        </div>
      </div>

      {sugestao && (
        <div style={st.sugestaoCard}>
          <div style={st.sugestaoHeader}>
            <span style={st.sugestaoTitle}>✨ Sugestões de campanha — {clienteSel?.nome}</span>
            <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
              <button onClick={() => {
                const blob = new Blob([`SUGESTÕES DE CAMPANHA — ${clienteSel?.nome}\n${'='.repeat(50)}\n\n${sugestao}`], { type: 'text/plain;charset=utf-8' })
                const url = URL.createObjectURL(blob)
                const a = document.createElement('a')
                a.href = url
                a.download = `sugestoes-${clienteSel?.nome?.toLowerCase().replace(/\s+/g, '-')}-${new Date().toISOString().split('T')[0]}.txt`
                a.click()
                URL.revokeObjectURL(url)
              }} style={st.btnDownload}>⬇ Baixar</button>
              <button onClick={() => setSugestao(null)} style={st.closeBtn}>✕</button>
            </div>
          </div>
          <div style={st.sugestaoTexto}>{sugestao}</div>
        </div>
      )}

      {loading && <div style={st.loading}>Carregando dados...</div>}

      {!loading && abaBI === 'overview' && (
        <div>
          <div style={st.kpisInterativos}>
            {kpis.map(k => (
              <button key={k.id} onClick={() => setMetricaSel(k.id)}
                style={{ ...st.kpiBtn, ...(metricaSel === k.id ? { ...st.kpiBtnAtivo, borderColor: k.color } : {}) }}>
                <div style={st.kpiLabel}>{k.label}</div>
                <div style={{ ...st.kpiVal, color: metricaSel === k.id ? k.color : 'var(--text)' }}>{k.val}</div>
                <div style={st.kpiSub}>{k.sub}</div>
                {metricaSel === k.id && <div style={{ ...st.kpiIndicador, background: k.color }} />}
              </button>
            ))}
          </div>

          {saldo !== null && (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginBottom: '10px' }}>
              <div style={{ background: 'var(--surface)', border: '0.5px solid var(--green)', borderRadius: 'var(--radius-md)', padding: '14px' }}>
                <div style={{ fontSize: '10px', color: 'var(--hint)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '6px' }}>💰 Saldo disponível</div>
                <div style={{ fontSize: '22px', fontWeight: '500', color: 'var(--green)', marginBottom: '4px' }}>
                  R$ {saldo.balance.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                </div>
                <div style={{ fontSize: '11px', color: 'var(--hint)' }}>Conta Meta Ads</div>
              </div>
              <div style={{ background: 'var(--surface)', border: '0.5px solid var(--border)', borderRadius: 'var(--radius-md)', padding: '14px' }}>
                <div style={{ fontSize: '10px', color: 'var(--hint)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '6px' }}>📊 Total gasto histórico</div>
                <div style={{ fontSize: '22px', fontWeight: '500', color: 'var(--text)', marginBottom: '4px' }}>
                  R$ {saldo.spent.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                </div>
                <div style={{ fontSize: '11px', color: 'var(--hint)' }}>Desde o início da conta</div>
              </div>
            </div>
          )}
          <div style={st.graficoCard}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
              <div style={st.cardTitle}>{metricaAtual?.label} por dia</div>
              <div style={{ fontSize: '11px', color: 'var(--hint)' }}>{diario.length} dias</div>
            </div>
            <GraficoLinhaInterativo dados={diario} metricaId={metricaSel} color={metricaAtual?.color || 'var(--copper)'} />
          </div>
          <div style={{ ...st.card, marginBottom: "10px" }}>
            <div style={st.cardTitle}>Resultados principais</div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: "10px" }}>
              {[
                { label: "Conversas iniciadas", tipo: "onsite_conversion.messaging_conversation_started_7d", icon: "💬" },
                { label: "Cliques no link", tipo: "link_click", icon: "🔗" },
                { label: "Engajamento", tipo: "post_engagement", icon: "❤️" },
                { label: "Visualizações de vídeo", tipo: "video_view", icon: "▶️" },
                { label: "Reações", tipo: "post_reaction", icon: "👍" },
              ].map((r, i) => {
                const val = actions.find(a => a.action_type === r.tipo)?.value || "0"
                return (
                  <div key={i} style={{ background: "var(--surface2)", borderRadius: "var(--radius-md)", padding: "12px", textAlign: "center" }}>
                    <div style={{ fontSize: "20px", marginBottom: "6px" }}>{r.icon}</div>
                    <div style={{ fontSize: "18px", fontWeight: "500", color: "var(--text)", marginBottom: "4px" }}>{parseInt(val).toLocaleString("pt-BR")}</div>
                    <div style={{ fontSize: "10px", color: "var(--hint)" }}>{r.label}</div>
                  </div>
                )
              })}
            </div>
          </div>

          <div style={st.grid2}>
            <div style={st.card}>
              <div style={st.cardTitle}>Distribuição por objetivo</div>
              <GraficoPizza dados={porObjetivo} />
            </div>
            <div style={st.card}>
              <div style={st.cardTitle}>Horários de maior alcance</div>
              <GraficoHorarios dados={horarios} />
            </div>
          </div>
        </div>
      )}

      {!loading && abaBI === 'campanhas' && (
        <div style={st.card}>
          <table style={st.table}>
            <thead>
              <tr>
                {['Campanha', 'Status', 'Objetivo', 'Investido', 'Impressões', 'Cliques', 'CTR', 'CPC', 'Performance'].map(h => (
                  <th key={h} style={st.th}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtradas.map((c, i) => {
                const ins = c.insights?.data?.[0]
                return (
                  <tr key={c.id} style={{ ...st.tr, ...(i % 2 === 0 ? {} : { background: 'var(--surface2)' }) }}>
                    <td style={st.td}><div style={st.campNome}>{c.name}</div></td>
                    <td style={st.td}><Badge status={c.status} /></td>
                    <td style={st.td}><span style={st.obj}>{c.objective?.replace('OUTCOME_', '') || '—'}</span></td>
                    <td style={st.td}>{ins ? `R$ ${parseFloat(ins.spend).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}` : '—'}</td>
                    <td style={st.td}>{ins ? parseInt(ins.impressions).toLocaleString('pt-BR') : '—'}</td>
                    <td style={st.td}>{ins ? parseInt(ins.clicks).toLocaleString('pt-BR') : '—'}</td>
                    <td style={{ ...st.td, color: ins && parseFloat(ins.ctr) > 1 ? 'var(--green)' : 'var(--amber)' }}>{ins ? `${parseFloat(ins.ctr).toFixed(2)}%` : '—'}</td>
                    <td style={st.td}>{ins ? `R$ ${parseFloat(ins.cpc || 0).toFixed(2)}` : '—'}</td>
                    <td style={{ ...st.td, minWidth: '80px' }}>
                      {ins && <BarraHorizontal valor={parseFloat(ins.spend || 0)} max={maxGasto} />}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      {!loading && abaBI === 'horarios' && (
        <div style={st.card}>
          <div style={st.cardTitle}>Impressões por hora do dia</div>
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: '6px', height: '120px', marginTop: '16px' }}>
            {horarios.map((d, i) => {
              const v = parseInt(d.impressions || 0)
              const max = Math.max(...horarios.map(h => parseInt(h.impressions || 0)))
              const h = max > 0 ? Math.max(8, (v / max) * 120) : 8
              const hora = d.hourly_stats_aggregated_by_advertiser_time_zone?.split(':')[0]
              const isPico = v === max
              return (
                <div key={i} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px' }}>
                  <div style={{ fontSize: '9px', color: isPico ? 'var(--copper)' : 'transparent' }}>{isPico ? v.toLocaleString('pt-BR') : '.'}</div>
                  <div style={{ width: '100%', height: `${h}px`, background: isPico ? 'var(--copper)' : 'var(--border2)', borderRadius: '3px 3px 0 0' }}
                    title={`${hora}h: ${v.toLocaleString('pt-BR')} impressões`} />
                  <div style={{ fontSize: '9px', color: isPico ? 'var(--copper)' : 'var(--hint)' }}>{hora}h</div>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {!loading && abaBI === 'criativos' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '12px' }}>
          {criativos
            .sort((a, b) => parseFloat(b.insights?.data?.[0]?.spend || 0) - parseFloat(a.insights?.data?.[0]?.spend || 0))
            .map((ad, i) => {
              const thumb = ad.creative?.thumbnail_url || ad.creative?.image_url
              const ins = ad.insights?.data?.[0]
              return (
                <div key={ad.id} style={{ background: 'var(--surface)', border: '0.5px solid var(--border)', borderRadius: 'var(--radius-lg)', overflow: 'hidden' }}>
                  <div style={{ position: 'relative' }}>
                    {thumb ? (
                      <img src={thumb} alt={ad.name} style={{ width: '100%', aspectRatio: '16/9', objectFit: 'contain', background: 'var(--surface2)', display: 'block' }} onError={e => { e.target.style.display='none' }} />
                    ) : (
                      <div style={{ width: '100%', aspectRatio: '16/9', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--surface2)', fontSize: '32px' }}>📷</div>
                    )}
                    {i === 0 && ins && (
                      <div style={{ position: 'absolute', top: '8px', right: '8px', background: 'var(--copper)', color: '#1a0e00', fontSize: '10px', fontWeight: '700', padding: '3px 8px', borderRadius: '20px' }}>Top</div>
                    )}
                  </div>
                  <div style={{ padding: '10px' }}>
                    <div style={{ fontSize: '12px', fontWeight: '500', color: 'var(--text)', marginBottom: '8px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{ad.name}</div>
                    {ins ? (
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px' }}>
                        {[
                          { label: 'Investido', val: `R$ ${parseFloat(ins.spend).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`, color: 'var(--copper)' },
                          { label: 'CTR', val: `${parseFloat(ins.ctr || 0).toFixed(2)}%`, color: parseFloat(ins.ctr) > 1 ? 'var(--green)' : 'var(--amber)' },
                          { label: 'Impressões', val: parseInt(ins.impressions || 0).toLocaleString('pt-BR'), color: 'var(--text)' },
                          { label: 'CPC', val: `R$ ${parseFloat(ins.cpc || 0).toFixed(2)}`, color: 'var(--text)' },
                        ].map((m, j) => (
                          <div key={j} style={{ background: 'var(--surface2)', borderRadius: 'var(--radius-sm)', padding: '6px 8px' }}>
                            <div style={{ fontSize: '9px', color: 'var(--hint)', textTransform: 'uppercase' }}>{m.label}</div>
                            <div style={{ fontSize: '13px', fontWeight: '500', color: m.color }}>{m.val}</div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div style={{ fontSize: '11px', color: 'var(--hint)', textAlign: 'center', padding: '8px' }}>Sem dados no período</div>
                    )}
                    {ins && (
                      <div style={{ marginTop: '8px' }}>
                        <div style={{ fontSize: '9px', color: 'var(--hint)', marginBottom: '3px' }}>Performance relativa</div>
                        <div style={{ background: 'var(--surface2)', borderRadius: '4px', height: '4px', overflow: 'hidden' }}>
                          <div style={{ width: maxSpendCriativo > 0 ? `${(parseFloat(ins.spend)/maxSpendCriativo)*100}%` : '0%', height: '100%', background: 'var(--copper)', borderRadius: '4px' }} />
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )
            })}
          {criativos.length === 0 && <div style={{ color: 'var(--muted)', fontSize: '13px', padding: '2rem' }}>Nenhum criativo encontrado.</div>}
        </div>
      )}

      {!loading && abaBI === 'publico' && (
        <div style={st.grid2}>
          <div style={st.card}>
            <div style={st.cardTitle}>Distribuição por gênero</div>
            <GraficoPizza dados={[
              { label: 'Feminino', valor: publico.filter(p => p.gender === 'female').reduce((a, p) => a + parseInt(p.impressions || 0), 0) },
              { label: 'Masculino', valor: publico.filter(p => p.gender === 'male').reduce((a, p) => a + parseInt(p.impressions || 0), 0) },
            ].filter(d => d.valor > 0)} />
          </div>
          <div style={st.card}>
            <div style={st.cardTitle}>Dispositivos</div>
            <GraficoPizza dados={dispositivos.map(d => ({
              label: d.device_platform === 'mobile_app' ? 'Mobile App' : d.device_platform === 'mobile_web' ? 'Mobile Web' : 'Desktop',
              valor: parseInt(d.impressions || 0)
            })).filter(d => d.valor > 0)} />
          </div>
          <div style={{ ...st.card, gridColumn: 'span 2' }}>
            <div style={st.cardTitle}>Faixa etária por gênero</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {['18-24','25-34','35-44','45-54','55-64','65+'].map(age => {
                const f = publico.filter(p => p.age === age && p.gender === 'female').reduce((a, p) => a + parseInt(p.impressions || 0), 0)
                const m = publico.filter(p => p.age === age && p.gender === 'male').reduce((a, p) => a + parseInt(p.impressions || 0), 0)
                const maxVal = Math.max(...['18-24','25-34','35-44','45-54','55-64','65+'].map(a => publico.filter(p => p.age === a).reduce((s, p) => s + parseInt(p.impressions || 0), 0)))
                const total = f + m
                if (total === 0) return null
                return (
                  <div key={age} style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <div style={{ fontSize: '11px', color: 'var(--muted)', width: '40px', flexShrink: 0 }}>{age}</div>
                    <div style={{ flex: 1, display: 'flex', gap: '3px', alignItems: 'center', height: '20px' }}>
                      <div style={{ height: '20px', width: maxVal > 0 ? `${(f/maxVal)*100}%` : '0%', background: 'var(--copper)', borderRadius: '3px', minWidth: f > 0 ? '4px' : '0', transition: 'width .3s' }} title={`Feminino: ${f.toLocaleString('pt-BR')}`} />
                      <div style={{ height: '20px', width: maxVal > 0 ? `${(m/maxVal)*100}%` : '0%', background: 'var(--blue)', borderRadius: '3px', minWidth: m > 0 ? '4px' : '0', transition: 'width .3s' }} title={`Masculino: ${m.toLocaleString('pt-BR')}`} />
                    </div>
                    <div style={{ fontSize: '11px', color: 'var(--text)', width: '90px', textAlign: 'right', flexShrink: 0 }}>{total.toLocaleString('pt-BR')} imp.</div>
                  </div>
                )
              })}
              <div style={{ display: 'flex', gap: '16px', marginTop: '4px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}><div style={{ width: '10px', height: '10px', background: 'var(--copper)', borderRadius: '2px' }} /><span style={{ fontSize: '11px', color: 'var(--muted)' }}>Feminino</span></div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}><div style={{ width: '10px', height: '10px', background: 'var(--blue)', borderRadius: '2px' }} /><span style={{ fontSize: '11px', color: 'var(--muted)' }}>Masculino</span></div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

const st = {
  loading: { color: 'var(--muted)', fontSize: '13px', padding: '2rem' },
  header: { display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '10px' },
  title: { fontSize: '16px', fontWeight: '500', color: 'var(--text)' },
  ctrl: { display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' },
  select: { fontSize: '12px', padding: '6px 10px', border: '0.5px solid var(--border2)', borderRadius: 'var(--radius-md)', background: 'var(--surface2)', color: 'var(--text)', cursor: 'pointer' },
  filtros: { display: 'flex', gap: '4px' },
  filtroBtn: { fontSize: '11px', padding: '5px 10px', border: '0.5px solid var(--border2)', borderRadius: 'var(--radius-md)', background: 'var(--surface2)', color: 'var(--muted)', cursor: 'pointer' },
  filtroBtnAtivo: { background: 'var(--copper-bg)', color: 'var(--copper)', borderColor: 'var(--copper-dim)' },
  abas: { display: 'flex', gap: '4px', marginBottom: '1.25rem', borderBottom: '0.5px solid var(--border)', paddingBottom: '0', alignItems: 'center' },
  abaBtn: { padding: '8px 16px', fontSize: '13px', background: 'none', border: 'none', borderBottom: '2px solid transparent', color: 'var(--muted)', cursor: 'pointer', marginBottom: '-1px' },
  abaBtnAtivo: { color: 'var(--copper)', borderBottomColor: 'var(--copper)', fontWeight: '500' },
  btnSugestao: { background: 'var(--copper)', color: '#1a0e00', border: 'none', borderRadius: 'var(--radius-md)', padding: '7px 14px', fontSize: '12px', fontWeight: '600', cursor: 'pointer' },
  sugestaoCard: { background: 'var(--surface)', border: '0.5px solid var(--copper-dim)', borderRadius: 'var(--radius-lg)', padding: '1.25rem', marginBottom: '1.25rem' },
  sugestaoHeader: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px' },
  sugestaoTitle: { fontSize: '13px', fontWeight: '600', color: 'var(--copper)' },
  sugestaoTexto: { fontSize: '13px', color: 'var(--text)', lineHeight: '1.7', whiteSpace: 'pre-wrap' },
  closeBtn: { background: 'none', border: 'none', color: 'var(--muted)', fontSize: '16px', cursor: 'pointer' },
  btnDownload: { fontSize: '11px', padding: '5px 10px', border: '0.5px solid var(--copper-dim)', borderRadius: 'var(--radius-md)', background: 'var(--copper-bg)', color: 'var(--copper)', cursor: 'pointer', fontWeight: '500' },
  kpisInterativos: { display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '8px', marginBottom: '0' },
  kpiBtn: { background: 'var(--surface)', border: '0.5px solid var(--border)', borderRadius: 'var(--radius-md)', padding: '14px', cursor: 'pointer', textAlign: 'left', position: 'relative', transition: 'all .15s', borderBottom: '2px solid transparent' },
  kpiBtnAtivo: { background: 'var(--surface)', borderBottomWidth: '2px' },
  kpiLabel: { fontSize: '10px', color: 'var(--hint)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '6px' },
  kpiVal: { fontSize: '20px', fontWeight: '500', marginBottom: '4px' },
  kpiSub: { fontSize: '11px', color: 'var(--hint)' },
  kpiIndicador: { position: 'absolute', bottom: '-1px', left: '0', right: '0', height: '2px', borderRadius: '0 0 2px 2px' },
  graficoCard: { background: 'var(--surface)', border: '0.5px solid var(--border)', borderRadius: '0 0 var(--radius-lg) var(--radius-lg)', padding: '1.25rem', marginBottom: '10px', borderTop: 'none' },
  grid2: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' },
  card: { background: 'var(--surface)', border: '0.5px solid var(--border)', borderRadius: 'var(--radius-lg)', padding: '1.25rem', marginBottom: '10px' },
  cardTitle: { fontSize: '12px', fontWeight: '500', color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '12px' },
  table: { width: '100%', borderCollapse: 'collapse' },
  th: { fontSize: '10px', color: 'var(--hint)', textTransform: 'uppercase', letterSpacing: '0.5px', padding: '8px 10px', textAlign: 'left', borderBottom: '0.5px solid var(--border)', whiteSpace: 'nowrap' },
  tr: { borderBottom: '0.5px solid var(--border)' },
  td: { fontSize: '12px', color: 'var(--text)', padding: '10px 10px', verticalAlign: 'middle' },
  campNome: { fontSize: '12px', fontWeight: '500', color: 'var(--text)', maxWidth: '200px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' },
  obj: { fontSize: '10px', color: 'var(--muted)', background: 'var(--surface2)', padding: '2px 6px', borderRadius: '4px' },
  badge: { display: 'inline-block', padding: '2px 8px', borderRadius: '20px', fontSize: '10px', fontWeight: '500', whiteSpace: 'nowrap' },
  semDados: { fontSize: '12px', color: 'var(--hint)', textAlign: 'center', padding: '1rem' },
}
