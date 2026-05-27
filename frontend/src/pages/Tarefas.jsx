import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

const prioridades = {
  alta: { label: 'Alta', color: 'var(--red)', bg: 'var(--red-bg)' },
  normal: { label: 'Normal', color: 'var(--amber)', bg: 'var(--amber-bg)' },
  baixa: { label: 'Baixa', color: 'var(--muted)', bg: 'var(--surface2)' },
}

const formVazio = {
  cliente_id: '', titulo: '', descricao: '',
  prioridade: 'normal', vencimento: '', status: 'pendente'
}

function BadgePrioridade({ prioridade }) {
  const p = prioridades[prioridade] || prioridades.normal
  return <span style={{ ...st.badge, color: p.color, background: p.bg }}>{p.label}</span>
}

function diasRestantes(vencimento) {
  if (!vencimento) return null
  const diff = Math.ceil((new Date(vencimento) - new Date()) / (1000 * 60 * 60 * 24))
  if (diff < 0) return { label: `${Math.abs(diff)}d atrasada`, color: 'var(--red)' }
  if (diff === 0) return { label: 'Vence hoje', color: 'var(--amber)' }
  if (diff <= 3) return { label: `${diff}d restantes`, color: 'var(--amber)' }
  return { label: `${diff}d restantes`, color: 'var(--hint)' }
}

export default function Tarefas() {
  const [tarefas, setTarefas] = useState([])
  const [clientes, setClientes] = useState([])
  const [loading, setLoading] = useState(true)
  const [modal, setModal] = useState(false)
  const [form, setForm] = useState(formVazio)
  const [salvando, setSalvando] = useState(false)
  const [filtro, setFiltro] = useState('pendente')
  const [editando, setEditando] = useState(null)

  useEffect(() => {
    fetchTarefas()
    fetchClientes()
  }, [])

  async function fetchTarefas() {
    const { data } = await supabase
      .from('tarefas')
      .select('*, clientes(nome)')
      .order('vencimento', { ascending: true, nullsFirst: false })
    setTarefas(data || [])
    setLoading(false)
  }

  async function fetchClientes() {
    const { data } = await supabase.from('clientes').select('id, nome').eq('status', 'ativo').order('nome')
    setClientes(data || [])
  }

  function abrirNova(clienteId = '') {
    setEditando(null)
    setForm({ ...formVazio, cliente_id: clienteId })
    setModal(true)
  }

  function abrirEditar(t) {
    setEditando(t)
    setForm({
      cliente_id: t.cliente_id || '',
      titulo: t.titulo || '',
      descricao: t.descricao || '',
      prioridade: t.prioridade || 'normal',
      vencimento: t.vencimento || '',
      status: t.status || 'pendente'
    })
    setModal(true)
  }

  async function salvar(e) {
    e.preventDefault()
    setSalvando(true)
    const payload = {
      cliente_id: form.cliente_id || null,
      titulo: form.titulo,
      descricao: form.descricao || null,
      prioridade: form.prioridade,
      vencimento: form.vencimento || null,
      status: form.status
    }
    if (editando) {
      await supabase.from('tarefas').update(payload).eq('id', editando.id)
    } else {
      await supabase.from('tarefas').insert(payload)
    }
    await fetchTarefas()
    setModal(false)
    setSalvando(false)
  }

  async function toggleStatus(t) {
    const novoStatus = t.status === 'pendente' ? 'concluida' : 'pendente'
    await supabase.from('tarefas').update({ status: novoStatus }).eq('id', t.id)
    setTarefas(prev => prev.map(x => x.id === t.id ? { ...x, status: novoStatus } : x))
  }

  async function excluir(id) {
    if (!confirm('Excluir esta tarefa?')) return
    await supabase.from('tarefas').delete().eq('id', id)
    setTarefas(prev => prev.filter(t => t.id !== id))
    setModal(false)
  }

  const filtradas = tarefas.filter(t => filtro === 'todas' ? true : t.status === filtro)
  const pendentes = tarefas.filter(t => t.status === 'pendente')
  const atrasadas = pendentes.filter(t => t.vencimento && new Date(t.vencimento) < new Date())
  const hj = pendentes.filter(t => t.vencimento && new Date(t.vencimento).toDateString() === new Date().toDateString())

  return (
    <div>
      <div style={st.header}>
        <div>
          <h1 style={st.title}>Tarefas</h1>
          <p style={st.sub}>
            <span style={{ color: 'var(--red)' }}>{atrasadas.length} atrasadas</span>
            {' · '}
            <span style={{ color: 'var(--amber)' }}>{hj.length} vencem hoje</span>
            {' · '}
            {pendentes.length} pendentes no total
          </p>
        </div>
        <button onClick={() => abrirNova()} style={st.btnAdd}>+ Nova tarefa</button>
      </div>

      <div style={st.filtros}>
        {[
          { id: 'pendente', label: `Pendentes (${pendentes.length})` },
          { id: 'concluida', label: `Concluídas (${tarefas.filter(t => t.status === 'concluida').length})` },
          { id: 'todas', label: `Todas (${tarefas.length})` },
        ].map(f => (
          <button key={f.id} onClick={() => setFiltro(f.id)}
            style={{ ...st.filtroBtn, ...(filtro === f.id ? st.filtroBtnAtivo : {}) }}>
            {f.label}
          </button>
        ))}
      </div>

      {loading && <div style={st.loading}>Carregando...</div>}

      <div style={st.lista}>
        {filtradas.length === 0 && <div style={st.empty}>Nenhuma tarefa encontrada.</div>}
        {filtradas.map(t => {
          const dias = diasRestantes(t.vencimento)
          const concluida = t.status === 'concluida'
          return (
            <div key={t.id} style={{ ...st.card, ...(concluida ? st.cardConcluida : {}) }}>
              <button onClick={() => toggleStatus(t)} style={{ ...st.checkbox, ...(concluida ? st.checkboxChecked : {}) }}>
                {concluida ? '✓' : ''}
              </button>
              <div style={st.cardBody}>
                <div style={st.cardTop}>
                  <div style={{ ...st.cardTitulo, ...(concluida ? { textDecoration: 'line-through', color: 'var(--hint)' } : {}) }}>
                    {t.titulo}
                  </div>
                  <div style={st.cardAcoes}>
                    <BadgePrioridade prioridade={t.prioridade} />
                    {dias && <span style={{ fontSize: '11px', color: dias.color, fontWeight: '500' }}>{dias.label}</span>}
                    <button onClick={() => abrirEditar(t)} style={st.btnEditar}>Editar</button>
                  </div>
                </div>
                {t.descricao && <div style={st.cardDesc}>{t.descricao}</div>}
                <div style={st.cardMeta}>
                  {t.clientes?.nome && <span style={st.cardCliente}>👤 {t.clientes.nome}</span>}
                  {t.vencimento && <span style={st.cardData}>📅 {new Date(t.vencimento).toLocaleDateString('pt-BR')}</span>}
                </div>
              </div>
            </div>
          )
        })}
      </div>

      {modal && (
        <div style={st.overlay}>
          <div style={st.modal}>
            <div style={st.modalHead}>
              <h2 style={st.modalTitle}>{editando ? 'Editar tarefa' : 'Nova tarefa'}</h2>
              <button onClick={() => setModal(false)} style={st.closeBtn}>✕</button>
            </div>
            <form onSubmit={salvar} style={st.form}>
              <div style={st.field}>
                <label style={st.label}>Título</label>
                <input style={st.input} value={form.titulo} onChange={e => setForm({ ...form, titulo: e.target.value })} required autoFocus />
              </div>
              <div style={st.field}>
                <label style={st.label}>Descrição</label>
                <textarea style={{ ...st.input, minHeight: '70px', resize: 'vertical' }} value={form.descricao} onChange={e => setForm({ ...form, descricao: e.target.value })} placeholder="Detalhes opcionais..." />
              </div>
              <div style={st.grid2}>
                <div style={st.field}>
                  <label style={st.label}>Cliente</label>
                  <select style={st.input} value={form.cliente_id} onChange={e => setForm({ ...form, cliente_id: e.target.value })}>
                    <option value="">Sem cliente</option>
                    {clientes.map(c => <option key={c.id} value={c.id}>{c.nome}</option>)}
                  </select>
                </div>
                <div style={st.field}>
                  <label style={st.label}>Vencimento</label>
                  <input style={st.input} type="date" value={form.vencimento} onChange={e => setForm({ ...form, vencimento: e.target.value })} />
                </div>
                <div style={st.field}>
                  <label style={st.label}>Prioridade</label>
                  <select style={st.input} value={form.prioridade} onChange={e => setForm({ ...form, prioridade: e.target.value })}>
                    <option value="baixa">Baixa</option>
                    <option value="normal">Normal</option>
                    <option value="alta">Alta</option>
                  </select>
                </div>
                <div style={st.field}>
                  <label style={st.label}>Status</label>
                  <select style={st.input} value={form.status} onChange={e => setForm({ ...form, status: e.target.value })}>
                    <option value="pendente">Pendente</option>
                    <option value="concluida">Concluída</option>
                  </select>
                </div>
              </div>
              <div style={st.modalFooter}>
                {editando && (
                  <button type="button" onClick={() => excluir(editando.id)} style={st.btnExcluir}>Excluir</button>
                )}
                <button type="submit" disabled={salvando} style={st.btnSalvar}>
                  {salvando ? 'Salvando...' : editando ? 'Salvar alterações' : 'Criar tarefa'}
                </button>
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
  header: { display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: '1.25rem' },
  title: { fontSize: '16px', fontWeight: '500', color: 'var(--text)', marginBottom: '2px' },
  sub: { fontSize: '12px', color: 'var(--muted)' },
  btnAdd: { background: 'var(--copper)', color: '#1a0e00', border: 'none', borderRadius: 'var(--radius-md)', padding: '7px 14px', fontSize: '12px', fontWeight: '600', cursor: 'pointer' },
  filtros: { display: 'flex', gap: '4px', marginBottom: '1.25rem' },
  filtroBtn: { fontSize: '12px', padding: '6px 14px', border: '0.5px solid var(--border2)', borderRadius: 'var(--radius-md)', background: 'var(--surface2)', color: 'var(--muted)', cursor: 'pointer' },
  filtroBtnAtivo: { background: 'var(--copper-bg)', color: 'var(--copper)', borderColor: 'var(--copper-dim)', fontWeight: '500' },
  lista: { display: 'flex', flexDirection: 'column', gap: '8px' },
  card: { background: 'var(--surface)', border: '0.5px solid var(--border)', borderRadius: 'var(--radius-lg)', padding: '12px 16px', display: 'flex', alignItems: 'flex-start', gap: '12px' },
  cardConcluida: { opacity: 0.6 },
  checkbox: { width: '20px', height: '20px', borderRadius: '50%', border: '1.5px solid var(--border2)', background: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '11px', color: 'var(--green)', flexShrink: 0, marginTop: '2px' },
  checkboxChecked: { background: 'var(--green-bg)', borderColor: 'var(--green)', color: 'var(--green)' },
  cardBody: { flex: 1, minWidth: 0 },
  cardTop: { display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '8px', marginBottom: '4px' },
  cardTitulo: { fontSize: '13px', fontWeight: '500', color: 'var(--text)', flex: 1 },
  cardAcoes: { display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 },
  cardDesc: { fontSize: '12px', color: 'var(--muted)', marginBottom: '6px', lineHeight: '1.4' },
  cardMeta: { display: 'flex', gap: '12px', alignItems: 'center' },
  cardCliente: { fontSize: '11px', color: 'var(--hint)' },
  cardData: { fontSize: '11px', color: 'var(--hint)' },
  badge: { display: 'inline-block', padding: '2px 8px', borderRadius: '20px', fontSize: '10px', fontWeight: '500', whiteSpace: 'nowrap' },
  btnEditar: { fontSize: '11px', padding: '3px 8px', border: '0.5px solid var(--border2)', borderRadius: 'var(--radius-md)', background: 'none', color: 'var(--muted)', cursor: 'pointer' },
  empty: { padding: '2rem', color: 'var(--muted)', fontSize: '13px', textAlign: 'center' },
  overlay: { position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100 },
  modal: { background: 'var(--surface)', border: '0.5px solid var(--border)', borderRadius: 'var(--radius-lg)', padding: '1.5rem', width: '100%', maxWidth: '480px', maxHeight: '90vh', overflowY: 'auto' },
  modalHead: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem' },
  modalTitle: { fontSize: '15px', fontWeight: '500', color: 'var(--text)' },
  closeBtn: { background: 'none', border: 'none', color: 'var(--muted)', fontSize: '16px', cursor: 'pointer' },
  form: { display: 'flex', flexDirection: 'column', gap: '1rem' },
  grid2: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' },
  field: { display: 'flex', flexDirection: 'column', gap: '6px' },
  label: { fontSize: '11px', color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '0.5px' },
  input: { background: 'var(--surface2)', border: '0.5px solid var(--border2)', borderRadius: 'var(--radius-md)', padding: '9px 12px', color: 'var(--text)', fontSize: '13px', outline: 'none', fontFamily: 'inherit' },
  modalFooter: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '0.5rem' },
  btnExcluir: { fontSize: '12px', padding: '8px 14px', border: '0.5px solid var(--red)', borderRadius: 'var(--radius-md)', background: 'var(--red-bg)', color: 'var(--red)', cursor: 'pointer' },
  btnSalvar: { background: 'var(--copper)', color: '#1a0e00', border: 'none', borderRadius: 'var(--radius-md)', padding: '9px 20px', fontWeight: '600', fontSize: '13px', cursor: 'pointer', marginLeft: 'auto' },
}
