import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

const TOKEN_META = 'YOUR_META_SYSTEM_USER_TOKEN'

export default function Configuracoes() {
  const [aba, setAba] = useState('integracoes')
  const [tokenStatus, setTokenStatus] = useState(null)
  const [novoToken, setNovoToken] = useState('')
  const [salvandoToken, setSalvandoToken] = useState(false)
  const [segmentos, setSegmentos] = useState([])
  const [novoSegmento, setNovoSegmento] = useState('')
  const [salvandoSeg, setSalvandoSeg] = useState(false)
  const [editandoSeg, setEditandoSeg] = useState(null)
  const [agencia, setAgencia] = useState({ nome: 'Castro AI', email: '', telefone: '', site: '', cnpj: '' })
  const [salvandoAgencia, setSalvandoAgencia] = useState(false)
  const [agenciaSalva, setAgenciaSalva] = useState(false)
  const [conhecimento, setConhecimento] = useState([])
  const [salvandoCtx, setSalvandoCtx] = useState({})
  const [ctxSalvo, setCtxSalvo] = useState({})

  useEffect(() => {
    if (aba === 'integracoes') verificarToken()
    if (aba === 'segmentos') fetchSegmentos()
    if (aba === 'agencia') fetchAgencia()
    if (aba === 'conhecimento') fetchConhecimento()
  }, [aba])

  async function verificarToken() {
    setTokenStatus(null)
    try {
      const res = await fetch(`https://graph.facebook.com/v19.0/me/adaccounts?fields=name,account_id&access_token=${TOKEN_META}`)
      const data = await res.json()
      if (data.error) setTokenStatus({ valido: false, msg: data.error.message, contas: [] })
      else setTokenStatus({ valido: true, msg: 'Token ativo e funcionando', contas: data.data || [] })
    } catch(e) { setTokenStatus({ valido: false, msg: 'Erro ao verificar token', contas: [] }) }
  }

  async function atualizarToken(e) {
    e.preventDefault()
    if (!novoToken.trim()) return
    setSalvandoToken(true)
    await supabase.from('integracoes').update({ access_token: novoToken.trim() }).eq('plataforma', 'meta')
    setSalvandoToken(false)
    setNovoToken('')
    alert('Token atualizado!')
  }

  async function fetchSegmentos() {
    const { data } = await supabase.from('segmentos').select('*').order('nome')
    setSegmentos(data || [])
  }

  async function adicionarSegmento(e) {
    e.preventDefault()
    if (!novoSegmento.trim()) return
    setSalvandoSeg(true)
    await supabase.from('segmentos').insert({ nome: novoSegmento.trim() })
    setNovoSegmento('')
    await fetchSegmentos()
    setSalvandoSeg(false)
  }

  async function salvarSegmento(id, nome) {
    await supabase.from('segmentos').update({ nome }).eq('id', id)
    setEditandoSeg(null)
    await fetchSegmentos()
  }

  async function excluirSegmento(id) {
    if (!confirm('Excluir este segmento?')) return
    await supabase.from('segmentos').delete().eq('id', id)
    await fetchSegmentos()
  }

  async function fetchAgencia() {
    const { data } = await supabase.from('configuracoes').select('*').eq('chave', 'agencia').single()
    if (data?.valor) setAgencia(data.valor)
  }

  async function salvarAgencia(e) {
    e.preventDefault()
    setSalvandoAgencia(true)
    await supabase.from('configuracoes').upsert({ chave: 'agencia', valor: agencia }, { onConflict: 'chave' })
    setSalvandoAgencia(false)
    setAgenciaSalva(true)
    setTimeout(() => setAgenciaSalva(false), 3000)
  }

  async function fetchConhecimento() {
    const { data } = await supabase.from('clientes').select('id, nome, contexto_estrategico').eq('status', 'ativo').order('nome')
    setConhecimento(data || [])
  }

  async function salvarContexto(id, texto) {
    setSalvandoCtx(prev => ({ ...prev, [id]: true }))
    await supabase.from('clientes').update({ contexto_estrategico: texto }).eq('id', id)
    setSalvandoCtx(prev => ({ ...prev, [id]: false }))
    setCtxSalvo(prev => ({ ...prev, [id]: true }))
    setTimeout(() => setCtxSalvo(prev => ({ ...prev, [id]: false })), 2000)
  }

  return (
    <div>
      <div style={st.header}>
        <h1 style={st.title}>Configurações</h1>
      </div>

      <div style={st.abas}>
        {[
          { id: 'integracoes', label: '🔌 Integrações' },
          { id: 'segmentos', label: '🏷️ Segmentos' },
          { id: 'agencia', label: '🏢 Agência' },
          { id: 'conhecimento', label: '🧠 Base de conhecimento' },
        ].map(a => (
          <button key={a.id} onClick={() => setAba(a.id)} style={{ ...st.abaBtn, ...(aba === a.id ? st.abaBtnAtivo : {}) }}>
            {a.label}
          </button>
        ))}
      </div>

      {/* Integrações */}
      {aba === 'integracoes' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div style={st.card}>
            <div style={st.intHeader}>
              <div>
                <div style={st.intTitle}>Meta Ads — System User Token</div>
                <div style={st.intSub}>Token único para todas as contas de cliente</div>
              </div>
              {tokenStatus && (
                <span style={{ ...st.badge, color: tokenStatus.valido ? 'var(--green)' : 'var(--red)', background: tokenStatus.valido ? 'var(--green-bg)' : 'var(--red-bg)' }}>
                  {tokenStatus.valido ? '✓ Ativo' : '✗ Inválido'}
                </span>
              )}
              {!tokenStatus && <span style={{ fontSize: '11px', color: 'var(--hint)' }}>Verificando...</span>}
            </div>
            {tokenStatus?.valido && (
              <div style={{ marginBottom: '12px' }}>
                <div style={{ fontSize: '11px', color: 'var(--hint)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '8px' }}>Contas com acesso ({tokenStatus.contas.length})</div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  {tokenStatus.contas.map(c => (
                    <div key={c.account_id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '6px 10px', background: 'var(--surface2)', borderRadius: 'var(--radius-sm)' }}>
                      <span style={{ fontSize: '12px', color: 'var(--text)' }}>{c.name}</span>
                      <span style={{ fontSize: '11px', color: 'var(--hint)' }}>act_{c.account_id}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
            {tokenStatus && !tokenStatus.valido && (
              <div style={{ fontSize: '12px', color: 'var(--red)', background: 'var(--red-bg)', padding: '8px 12px', borderRadius: 'var(--radius-sm)', marginBottom: '12px' }}>{tokenStatus.msg}</div>
            )}
            <div style={{ height: '0.5px', background: 'var(--border)', margin: '12px 0' }} />
            <form onSubmit={atualizarToken} style={{ display: 'flex', gap: '10px', alignItems: 'flex-end' }}>
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <label style={st.label}>Atualizar token Meta</label>
                <input style={st.input} type="password" value={novoToken} onChange={e => setNovoToken(e.target.value)} placeholder="Cole o novo token do System User" />
              </div>
              <button type="submit" disabled={salvandoToken || !novoToken} style={st.btnSalvar}>{salvandoToken ? 'Atualizando...' : 'Atualizar'}</button>
            </form>
          </div>
          <div style={st.card}>
            <div style={st.intHeader}>
              <div>
                <div style={st.intTitle}>Google Ads</div>
                <div style={st.intSub}>Integração via API Google Ads</div>
              </div>
              <span style={{ ...st.badge, color: 'var(--hint)', background: 'var(--surface2)' }}>⏳ Pendente</span>
            </div>
            <p style={{ fontSize: '12px', color: 'var(--muted)', paddingTop: '8px' }}>Aguardando aprovação da API de produção do Google Ads.</p>
          </div>
        </div>
      )}

      {/* Segmentos */}
      {aba === 'segmentos' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div style={st.card}>
            <div style={st.cardTitle}>Segmentos cadastrados</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', marginBottom: '16px' }}>
              {segmentos.map(s => (
                <div key={s.id} style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '8px 10px', background: 'var(--surface2)', borderRadius: 'var(--radius-sm)' }}>
                  {editandoSeg === s.id ? (
                    <>
                      <input style={{ ...st.input, flex: 1, padding: '4px 8px' }} defaultValue={s.nome} autoFocus
                        onKeyDown={e => { if (e.key === 'Enter') salvarSegmento(s.id, e.target.value); if (e.key === 'Escape') setEditandoSeg(null) }} />
                      <button onClick={e => salvarSegmento(s.id, e.target.closest('div').querySelector('input').value)} style={st.btnSalvarSm}>Salvar</button>
                      <button onClick={() => setEditandoSeg(null)} style={st.btnCancelar}>Cancelar</button>
                    </>
                  ) : (
                    <>
                      <span style={{ flex: 1, fontSize: '13px', color: 'var(--text)' }}>{s.nome}</span>
                      <button onClick={() => setEditandoSeg(s.id)} style={st.btnEditar}>Editar</button>
                      <button onClick={() => excluirSegmento(s.id)} style={st.btnExcluir}>Excluir</button>
                    </>
                  )}
                </div>
              ))}
              {segmentos.length === 0 && <p style={{ fontSize: '12px', color: 'var(--muted)', textAlign: 'center', padding: '1rem' }}>Nenhum segmento cadastrado.</p>}
            </div>
            <form onSubmit={adicionarSegmento} style={{ display: 'flex', gap: '8px' }}>
              <input style={{ ...st.input, flex: 1 }} value={novoSegmento} onChange={e => setNovoSegmento(e.target.value)} placeholder="Nome do novo segmento..." />
              <button type="submit" disabled={salvandoSeg || !novoSegmento.trim()} style={st.btnSalvar}>{salvandoSeg ? 'Adicionando...' : '+ Adicionar'}</button>
            </form>
          </div>
        </div>
      )}

      {/* Agência */}
      {aba === 'agencia' && (
        <div style={st.card}>
          <div style={st.cardTitle}>Dados da agência</div>
          <form onSubmit={salvarAgencia} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div style={st.grid2}>
              <div style={st.field}>
                <label style={st.label}>Nome da agência</label>
                <input style={st.input} value={agencia.nome} onChange={e => setAgencia({...agencia, nome: e.target.value})} placeholder="Ex: Castro AI" />
              </div>
              <div style={st.field}>
                <label style={st.label}>CNPJ</label>
                <input style={st.input} value={agencia.cnpj} onChange={e => setAgencia({...agencia, cnpj: e.target.value})} placeholder="00.000.000/0001-00" />
              </div>
              <div style={st.field}>
                <label style={st.label}>E-mail</label>
                <input style={st.input} type="email" value={agencia.email} onChange={e => setAgencia({...agencia, email: e.target.value})} placeholder="contato@castroai.com.br" />
              </div>
              <div style={st.field}>
                <label style={st.label}>Telefone / WhatsApp</label>
                <input style={st.input} value={agencia.telefone} onChange={e => setAgencia({...agencia, telefone: e.target.value})} placeholder="(61) 99999-9999" />
              </div>
              <div style={{ ...st.field, gridColumn: 'span 2' }}>
                <label style={st.label}>Site</label>
                <input style={st.input} value={agencia.site} onChange={e => setAgencia({...agencia, site: e.target.value})} placeholder="https://castroai.com.br" />
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', justifyContent: 'flex-end' }}>
              {agenciaSalva && <span style={{ fontSize: '12px', color: 'var(--green)' }}>✓ Salvo com sucesso!</span>}
              <button type="submit" disabled={salvandoAgencia} style={st.btnSalvar}>{salvandoAgencia ? 'Salvando...' : 'Salvar dados'}</button>
            </div>
          </form>
        </div>
      )}

      {/* Base de conhecimento */}
      {aba === 'conhecimento' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <p style={{ fontSize: '12px', color: 'var(--muted)', marginBottom: '4px' }}>
            Adicione contexto estratégico por cliente. Essas informações são usadas pela IA para gerar análises mais precisas — ticket médio, sazonalidade, restrições, histórico relevante, tom de comunicação.
          </p>
          {conhecimento.length === 0 && (
            <div style={{ ...st.card, textAlign: 'center', color: 'var(--muted)', fontSize: '13px', padding: '2rem' }}>
              Nenhum cliente ativo encontrado.
            </div>
          )}
          {conhecimento.map(c => (
            <div key={c.id} style={st.card}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px' }}>
                <div style={st.intTitle}>{c.nome}</div>
                {ctxSalvo[c.id] && <span style={{ fontSize: '11px', color: 'var(--green)' }}>✓ Salvo</span>}
                {salvandoCtx[c.id] && <span style={{ fontSize: '11px', color: 'var(--hint)' }}>Salvando...</span>}
              </div>
              <textarea
                style={{ ...st.input, minHeight: '100px', resize: 'vertical', width: '100%', boxSizing: 'border-box' }}
                defaultValue={c.contexto_estrategico || ''}
                placeholder="Ex: Ticket médio R$150, atende mulheres 25-45, não trabalha com promoções agressivas, pico de vendas em datas comemorativas..."
                onBlur={e => salvarContexto(c.id, e.target.value)}
              />
              <div style={{ fontSize: '11px', color: 'var(--hint)', marginTop: '4px' }}>Salvo automaticamente ao sair do campo</div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

const st = {
  header: { marginBottom: '1.25rem' },
  title: { fontSize: '16px', fontWeight: '500', color: 'var(--text)' },
  abas: { display: 'flex', gap: '4px', marginBottom: '1.25rem', borderBottom: '0.5px solid var(--border)' },
  abaBtn: { padding: '8px 16px', fontSize: '13px', background: 'none', border: 'none', borderBottom: '2px solid transparent', color: 'var(--muted)', cursor: 'pointer', marginBottom: '-1px' },
  abaBtnAtivo: { color: 'var(--copper)', borderBottomColor: 'var(--copper)', fontWeight: '500' },
  card: { background: 'var(--surface)', border: '0.5px solid var(--border)', borderRadius: 'var(--radius-lg)', padding: '1.25rem', marginBottom: '10px' },
  cardTitle: { fontSize: '12px', fontWeight: '500', color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '12px' },
  intHeader: { display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: '12px' },
  intTitle: { fontSize: '14px', fontWeight: '500', color: 'var(--text)', marginBottom: '2px' },
  intSub: { fontSize: '11px', color: 'var(--muted)' },
  badge: { display: 'inline-block', padding: '3px 10px', borderRadius: '20px', fontSize: '11px', fontWeight: '500', whiteSpace: 'nowrap' },
  grid2: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' },
  field: { display: 'flex', flexDirection: 'column', gap: '6px' },
  label: { fontSize: '11px', color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '0.5px' },
  input: { background: 'var(--surface2)', border: '0.5px solid var(--border2)', borderRadius: 'var(--radius-md)', padding: '9px 12px', color: 'var(--text)', fontSize: '13px', outline: 'none', fontFamily: 'inherit' },
  btnSalvar: { background: 'var(--copper)', color: '#1a0e00', border: 'none', borderRadius: 'var(--radius-md)', padding: '9px 16px', fontWeight: '600', fontSize: '12px', cursor: 'pointer' },
  btnSalvarSm: { fontSize: '11px', padding: '4px 10px', background: 'var(--copper)', color: '#1a0e00', border: 'none', borderRadius: 'var(--radius-md)', cursor: 'pointer', fontWeight: '600' },
  btnCancelar: { fontSize: '11px', padding: '4px 10px', background: 'none', color: 'var(--muted)', border: '0.5px solid var(--border2)', borderRadius: 'var(--radius-md)', cursor: 'pointer' },
  btnEditar: { fontSize: '11px', padding: '4px 10px', border: '0.5px solid var(--border2)', borderRadius: 'var(--radius-md)', background: 'none', color: 'var(--muted)', cursor: 'pointer' },
  btnExcluir: { fontSize: '11px', padding: '4px 10px', border: '0.5px solid var(--red)', borderRadius: 'var(--radius-md)', background: 'var(--red-bg)', color: 'var(--red)', cursor: 'pointer' },
}
