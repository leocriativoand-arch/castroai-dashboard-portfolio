import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

export default function Onboarding() {
  const token = window.location.pathname.split('/onboarding/')[1]
  const [cliente, setCliente] = useState(null)
  const [loading, setLoading] = useState(true)
  const [enviado, setEnviado] = useState(false)
  const [salvando, setSalvando] = useState(false)
  const [form, setForm] = useState({
    ticket_medio: '',
    principais_produtos: '',
    publico_principal: '',
    concorrentes: '',
    sazonalidade: '',
    restricoes: '',
    observacoes: ''
  })

  useEffect(() => {
    async function init() {
      if (!token) { setLoading(false); return }
      const { data } = await supabase
        .from('clientes')
        .select('id, nome, segmentos(nome), onboarding_completo')
        .eq('onboarding_token', token)
        .single()
      setCliente(data || null)
      setLoading(false)
    }
    init()
  }, [])

  async function salvar(e) {
    e.preventDefault()
    setSalvando(true)
    const contexto = `INFORMAÇÕES DO CLIENTE (preenchidas pelo próprio cliente):
- Ticket médio: ${form.ticket_medio || 'Não informado'}
- Principais produtos/serviços: ${form.principais_produtos || 'Não informado'}
- Público principal: ${form.publico_principal || 'Não informado'}
- Concorrentes: ${form.concorrentes || 'Não informado'}
- Sazonalidade: ${form.sazonalidade || 'Não informado'}
- Restrições/observações importantes: ${form.restricoes || 'Não informado'}
- Observações gerais: ${form.observacoes || 'Não informado'}`

    await supabase.from('clientes').update({
      contexto_estrategico: contexto,
      onboarding_completo: true
    }).eq('id', cliente.id)

    setSalvando(false)
    setEnviado(true)
  }

  if (loading) return (
    <div style={st.centro}>
      <div style={st.hint}>Carregando...</div>
    </div>
  )

  if (!token || !cliente) return (
    <div style={st.centro}>
      <div style={st.erro}>
        <div style={{ fontSize: '32px', marginBottom: '12px' }}>🔗</div>
        <div style={st.erroTitle}>Link inválido</div>
        <div style={st.erroSub}>Este link de onboarding não existe ou expirou.</div>
      </div>
    </div>
  )

  if (enviado) return (
    <div style={st.centro}>
      <div style={st.sucesso}>
        <div style={{ fontSize: '48px', marginBottom: '16px' }}>✅</div>
        <div style={st.sucessoTitle}>Informações enviadas!</div>
        <div style={st.sucessoSub}>Obrigado, {cliente.nome}! Recebemos suas informações e já vamos usá-las para personalizar ainda mais as suas campanhas.</div>
      </div>
    </div>
  )

  return (
    <div style={st.page}>
      <div style={st.container}>
        <div style={st.header}>
          <div style={st.logo}>castro<span style={{ color: '#C47B3A' }}>ai</span></div>
          <div style={st.headerSub}>Formulário de onboarding</div>
        </div>

        <div style={st.boas}>
          <h1 style={st.boasTitle}>Olá, {cliente.nome}! 👋</h1>
          <p style={st.boasSub}>
            Para criarmos campanhas cada vez mais assertivas para o seu negócio, precisamos entender melhor como ele funciona. 
            Leva menos de 5 minutos e faz toda a diferença nos resultados.
          </p>
        </div>

        <form onSubmit={salvar} style={st.form}>
          <div style={st.campo}>
            <label style={st.label}>💰 Qual é o ticket médio do seu produto ou serviço?</label>
            <p style={st.dica}>Ex: R$ 150 por sessão, R$ 800 por pacote, R$ 50 por produto</p>
            <input style={st.input} value={form.ticket_medio} onChange={e => setForm({...form, ticket_medio: e.target.value})} placeholder="R$ ..." />
          </div>

          <div style={st.campo}>
            <label style={st.label}>🛍️ Quais são seus principais produtos ou serviços?</label>
            <p style={st.dica}>Liste os 3-5 mais importantes, em ordem de prioridade</p>
            <textarea style={st.textarea} value={form.principais_produtos} onChange={e => setForm({...form, principais_produtos: e.target.value})} placeholder="Ex: Depilação a laser, Harmonização facial, Limpeza de pele..." />
          </div>

          <div style={st.campo}>
            <label style={st.label}>👥 Quem é o seu cliente ideal?</label>
            <p style={st.dica}>Descreva a pessoa que mais compra de você — idade, perfil, o que busca</p>
            <textarea style={st.textarea} value={form.publico_principal} onChange={e => setForm({...form, publico_principal: e.target.value})} placeholder="Ex: Mulheres de 25 a 45 anos, que se preocupam com aparência e buscam praticidade..." />
          </div>

          <div style={st.campo}>
            <label style={st.label}>🏆 Quem são seus principais concorrentes?</label>
            <p style={st.dica}>Pode ser pelo nome ou descrever o tipo de negócio</p>
            <input style={st.input} value={form.concorrentes} onChange={e => setForm({...form, concorrentes: e.target.value})} placeholder="Ex: Clínica X, estúdios de depilação da região..." />
          </div>

          <div style={st.campo}>
            <label style={st.label}>📅 Seu negócio tem sazonalidade?</label>
            <p style={st.dica}>Épocas do ano em que vende mais ou menos</p>
            <input style={st.input} value={form.sazonalidade} onChange={e => setForm({...form, sazonalidade: e.target.value})} placeholder="Ex: Vendo mais no verão e em datas comemorativas..." />
          </div>

          <div style={st.campo}>
            <label style={st.label}>🚫 Tem alguma restrição importante que devemos saber?</label>
            <p style={st.dica}>Públicos que não quer atingir, produtos que não quer anunciar, etc.</p>
            <textarea style={st.textarea} value={form.restricoes} onChange={e => setForm({...form, restricoes: e.target.value})} placeholder="Ex: Não atendemos menores de 18 anos, não fazemos promoções acima de 30%..." />
          </div>

          <div style={st.campo}>
            <label style={st.label}>💬 Alguma observação adicional?</label>
            <p style={st.dica}>Qualquer informação que achar relevante para as campanhas</p>
            <textarea style={st.textarea} value={form.observacoes} onChange={e => setForm({...form, observacoes: e.target.value})} placeholder="Espaço livre para o que quiser compartilhar..." />
          </div>

          <button type="submit" disabled={salvando} style={st.btnEnviar}>
            {salvando ? 'Enviando...' : 'Enviar informações ✓'}
          </button>
        </form>

        <div style={st.footer}>Castro AI · Gestão de tráfego pago</div>
      </div>
    </div>
  )
}

const st = {
  page: { minHeight: '100vh', background: '#0f0f0f', padding: '2rem 1rem' },
  container: { maxWidth: '600px', margin: '0 auto' },
  header: { textAlign: 'center', marginBottom: '2rem' },
  logo: { fontSize: '24px', fontWeight: '700', color: '#fff', letterSpacing: '-0.5px', marginBottom: '4px' },
  headerSub: { fontSize: '13px', color: '#666' },
  boas: { background: '#1a1a1a', border: '0.5px solid #2a2a2a', borderRadius: '12px', padding: '1.5rem', marginBottom: '1.5rem' },
  boasTitle: { fontSize: '20px', fontWeight: '600', color: '#fff', marginBottom: '10px' },
  boasSub: { fontSize: '14px', color: '#999', lineHeight: '1.6' },
  form: { display: 'flex', flexDirection: 'column', gap: '1.25rem' },
  campo: { background: '#1a1a1a', border: '0.5px solid #2a2a2a', borderRadius: '12px', padding: '1.25rem' },
  label: { fontSize: '14px', fontWeight: '600', color: '#fff', display: 'block', marginBottom: '4px' },
  dica: { fontSize: '12px', color: '#666', marginBottom: '10px', marginTop: '2px' },
  input: { width: '100%', background: '#111', border: '0.5px solid #333', borderRadius: '8px', padding: '10px 14px', color: '#fff', fontSize: '13px', outline: 'none', boxSizing: 'border-box', fontFamily: 'inherit' },
  textarea: { width: '100%', background: '#111', border: '0.5px solid #333', borderRadius: '8px', padding: '10px 14px', color: '#fff', fontSize: '13px', outline: 'none', minHeight: '90px', resize: 'vertical', boxSizing: 'border-box', fontFamily: 'inherit' },
  btnEnviar: { background: '#C47B3A', color: '#1a0e00', border: 'none', borderRadius: '10px', padding: '14px', fontSize: '15px', fontWeight: '700', cursor: 'pointer', marginTop: '8px' },
  footer: { textAlign: 'center', fontSize: '11px', color: '#444', marginTop: '2rem', paddingBottom: '1rem' },
  centro: { minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#0f0f0f' },
  erro: { textAlign: 'center', padding: '2rem' },
  erroTitle: { fontSize: '18px', fontWeight: '600', color: '#fff', marginBottom: '8px' },
  erroSub: { fontSize: '13px', color: '#666' },
  sucesso: { textAlign: 'center', padding: '2rem', maxWidth: '400px' },
  sucessoTitle: { fontSize: '22px', fontWeight: '600', color: '#fff', marginBottom: '12px' },
  sucessoSub: { fontSize: '14px', color: '#999', lineHeight: '1.6' },
  hint: { fontSize: '13px', color: '#666' },
}
