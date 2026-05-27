import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

const colunas = [
  { id: 'prospeccao', label: 'Prospecção', color: 'var(--blue)' },
  { id: 'tratativa', label: 'Em tratativa', color: 'var(--amber)' },
  { id: 'fechado', label: 'Fechado', color: 'var(--green)' },
  { id: 'perdido', label: 'Perdido', color: 'var(--red)' },
]

const dotColors = {
  prospeccao: 'var(--blue)',
  tratativa: 'var(--amber)',
  fechado: 'var(--green)',
  perdido: 'var(--red)',
}

function Card({ item, onMover }) {
  return (
    <div style={styles.kcard}>
      <div style={styles.kcardName}>{item.nome}</div>
      <div style={styles.kcardSeg}>{item.segmento || '—'} · {(item.plataformas || []).join(', ') || '—'}</div>
      <div style={styles.kcardFooter}>
        <span style={styles.kcardVal}>
          R$ {(item.valor_estimado || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}/mês
        </span>
        <span style={styles.kcardDate}>
          <span style={{ ...styles.dot, background: dotColors[item.etapa] }} />
          {item.data_reuniao ? new Date(item.data_reuniao).toLocaleDateString('pt-BR') : item.etapa}
        </span>
      </div>
      <div style={styles.kcardActions}>
        {colunas.filter(c => c.id !== item.etapa).map(c => (
          <button key={c.id} onClick={() => onMover(item.id, c.id)} style={{ ...styles.moveBtn, color: c.color }}>
            → {c.label}
          </button>
        ))}
      </div>
    </div>
  )
}

export default function Kanban() {
  const [negociacoes, setNegociacoes] = useState([])
  const [loading, setLoading] = useState(true)
  const [modal, setModal] = useState(false)
  const [form, setForm] = useState({ nome: '', segmento: '', valor_estimado: '', etapa: 'prospeccao', plataformas: '' })

  useEffect(() => { fetchNegociacoes() }, [])

  async function fetchNegociacoes() {
    const { data } = await supabase
      .from('negociacoes')
      .select('*')
      .order('criado_em', { ascending: false })
    setNegociacoes(data || [])
    setLoading(false)
  }

  async function moverEtapa(id, etapa) {
    await supabase.from('negociacoes').update({ etapa, atualizado_em: new Date().toISOString() }).eq('id', id)
    setNegociacoes(prev => prev.map(n => n.id === id ? { ...n, etapa } : n))
  }

  async function salvarNovo(e) {
    e.preventDefault()
    const payload = {
      nome: form.nome,
      segmento: form.segmento,
      valor_estimado: Number(form.valor_estimado),
      etapa: form.etapa,
      plataformas: form.plataformas ? form.plataformas.split(',').map(p => p.trim()) : [],
    }
    const { data } = await supabase.from('negociacoes').insert(payload).select().single()
    if (data) {
      setNegociacoes(prev => [data, ...prev])
      setModal(false)
      setForm({ nome: '', segmento: '', valor_estimado: '', etapa: 'prospeccao', plataformas: '' })
    }
  }

  const porEtapa = (etapa) => negociacoes.filter(n => n.etapa === etapa)
  const potencial = negociacoes.filter(n => n.etapa !== 'perdido').reduce((a, n) => a + (n.valor_estimado || 0), 0)

  if (loading) return <div style={{ color: 'var(--muted)', fontSize: '13px', padding: '2rem' }}>Carregando...</div>

  return (
    <div>
      <div style={styles.header}>
        <div>
          <h1 style={styles.title}>Pipeline comercial</h1>
          <p style={styles.sub}>Potencial · <span style={{ color: 'var(--copper)' }}>R$ {potencial.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}/mês</span></p>
        </div>
        <button onClick={() => setModal(true)} style={styles.addBtn}>+ Nova negociação</button>
      </div>

      <div style={styles.kanban}>
        {colunas.map(col => (
          <div key={col.id} style={styles.kol}>
            <div style={styles.kolHead}>
              <span style={{ color: col.color }}>{col.label}</span>
              <span style={styles.kcount}>{porEtapa(col.id).length}</span>
            </div>
            {porEtapa(col.id).map(item => (
              <Card key={item.id} item={item} onMover={moverEtapa} />
            ))}
            {porEtapa(col.id).length === 0 && (
              <p style={styles.empty}>Vazio</p>
            )}
          </div>
        ))}
      </div>

      {modal && (
        <div style={styles.overlay}>
          <div style={styles.modal}>
            <div style={styles.modalHead}>
              <h2 style={styles.modalTitle}>Nova negociação</h2>
              <button onClick={() => setModal(false)} style={styles.closeBtn}>✕</button>
            </div>
            <form onSubmit={salvarNovo} style={styles.form}>
              <div style={styles.field}>
                <label style={styles.label}>Nome do cliente</label>
                <input style={styles.input} value={form.nome} onChange={e => setForm({ ...form, nome: e.target.value })} required />
              </div>
              <div style={styles.field}>
                <label style={styles.label}>Segmento</label>
                <input style={styles.input} value={form.segmento} onChange={e => setForm({ ...form, segmento: e.target.value })} />
              </div>
              <div style={styles.field}>
                <label style={styles.label}>Valor estimado (R$/mês)</label>
                <input style={styles.input} type="number" value={form.valor_estimado} onChange={e => setForm({ ...form, valor_estimado: e.target.value })} />
              </div>
              <div style={styles.field}>
                <label style={styles.label}>Plataformas (separadas por vírgula)</label>
                <input style={styles.input} value={form.plataformas} onChange={e => setForm({ ...form, plataformas: e.target.value })} placeholder="Meta Ads, Google Ads" />
              </div>
              <div style={styles.field}>
                <label style={styles.label}>Etapa</label>
                <select style={styles.input} value={form.etapa} onChange={e => setForm({ ...form, etapa: e.target.value })}>
                  {colunas.map(c => <option key={c.id} value={c.id}>{c.label}</option>)}
                </select>
              </div>
              <button type="submit" style={styles.saveBtn}>Salvar</button>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

const styles = {
  header: { display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: '1.25rem' },
  title: { fontSize: '16px', fontWeight: '500', color: 'var(--text)', marginBottom: '2px' },
  sub: { fontSize: '12px', color: 'var(--muted)' },
  addBtn: { background: 'var(--copper)', color: '#1a0e00', border: 'none', borderRadius: 'var(--radius-md)', padding: '8px 14px', fontSize: '12px', fontWeight: '600', cursor: 'pointer' },
  kanban: { display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '10px' },
  kol: { background: 'var(--surface)', border: '0.5px solid var(--border)', borderRadius: 'var(--radius-lg)', padding: '10px', minHeight: '200px' },
  kolHead: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px', fontSize: '11px', fontWeight: '500', textTransform: 'uppercase', letterSpacing: '0.5px' },
  kcount: { background: 'var(--surface2)', border: '0.5px solid var(--border2)', borderRadius: '20px', padding: '1px 7px', fontSize: '10px', color: 'var(--muted)' },
  kcard: { background: 'var(--surface2)', border: '0.5px solid var(--border)', borderRadius: 'var(--radius-md)', padding: '10px', marginBottom: '8px' },
  kcardName: { fontSize: '12px', fontWeight: '500', color: 'var(--text)', marginBottom: '2px' },
  kcardSeg: { fontSize: '10px', color: 'var(--muted)', marginBottom: '8px' },
  kcardFooter: { display: 'flex', alignItems: 'center', justifyContent: 'space-between' },
  kcardVal: { fontSize: '11px', fontWeight: '500', color: 'var(--copper)' },
  kcardDate: { fontSize: '10px', color: 'var(--hint)', display: 'flex', alignItems: 'center', gap: '4px' },
  dot: { width: '6px', height: '6px', borderRadius: '50%', display: 'inline-block', flexShrink: 0 },
  kcardActions: { display: 'flex', flexWrap: 'wrap', gap: '4px', marginTop: '8px', borderTop: '0.5px solid var(--border)', paddingTop: '8px' },
  moveBtn: { background: 'none', border: 'none', fontSize: '10px', cursor: 'pointer', padding: '2px 4px' },
  empty: { fontSize: '11px', color: 'var(--hint)', textAlign: 'center', padding: '1rem 0' },
  overlay: { position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100 },
  modal: { background: 'var(--surface)', border: '0.5px solid var(--border)', borderRadius: 'var(--radius-lg)', padding: '1.5rem', width: '100%', maxWidth: '420px' },
  modalHead: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem' },
  modalTitle: { fontSize: '15px', fontWeight: '500', color: 'var(--text)' },
  closeBtn: { background: 'none', border: 'none', color: 'var(--muted)', fontSize: '16px', cursor: 'pointer' },
  form: { display: 'flex', flexDirection: 'column', gap: '1rem' },
  field: { display: 'flex', flexDirection: 'column', gap: '6px' },
  label: { fontSize: '12px', color: 'var(--muted)' },
  input: { background: 'var(--surface2)', border: '0.5px solid var(--border2)', borderRadius: 'var(--radius-md)', padding: '9px 12px', color: 'var(--text)', fontSize: '13px', outline: 'none' },
  saveBtn: { background: 'var(--copper)', color: '#1a0e00', border: 'none', borderRadius: 'var(--radius-md)', padding: '10px', fontWeight: '600', fontSize: '13px', cursor: 'pointer', marginTop: '0.5rem' },
}
