import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, CarFront, Check, Download, LogOut, Plus, Search, SlidersHorizontal, Trash2, X } from 'lucide-react'
import './App.css'

const API = (import.meta.env.VITE_API_URL || 'http://localhost:8080').replace(/\/$/, '')
const PAGE_SIZE = 10
const CURRENT_YEAR = new Date().getFullYear()
const EMPTY_CAR = { modelo: '', ano: '', cor: '', cavalosDePotencia: '', fabricante: '', pais: '' }
const EMPTY_FILTERS = { modelo: '', fabricante: '', pais: '' }

async function request(path, options = {}) {
  const response = await fetch(`${API}${path}`, options)
  if (!response.ok) {
    let message = ''
    try { message = (await response.json()).message || '' } catch { /* a few API errors have no JSON body */ }
    throw new Error(message || `A solicitação falhou (${response.status}).`)
  }
  return response.status === 204 ? null : response.json()
}

function normalizeSearch(value) {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
}

function Brand({ compact = false }) {
  return <a className={`brand${compact ? ' brand-compact' : ''}`} href="#inicio" aria-label="Garagem — início">
    <span className="brand-mark" aria-hidden="true"><CarFront size={20} strokeWidth={2.2} /></span>
    <span>garagem<span className="brand-dot">.</span></span>
  </a>
}

function LoginPage({ onLogin }) {
  const [credentials, setCredentials] = useState({ email: '', password: '' })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function submit(event) {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      const result = await request('/api/usuarios/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(credentials),
      })
      onLogin(result.token)
    } catch (err) {
      setError(err.message || 'Não foi possível entrar. Confira o email e a senha.')
    } finally {
      setBusy(false)
    }
  }

  return <main className="login-page">
    <section className="login-brand-panel" aria-label="Garagem">
      <Brand />
      <div className="login-brand-copy">
        <span className="login-rule" aria-hidden="true" />
        <p>INVENTÁRIO DE VEÍCULOS</p>
        <h1>Frota em<br /><em>ordem.</em></h1>
        <div className="login-fields" aria-hidden="true"><span>MODELO</span><span>ANO</span><span>FABRICANTE</span></div>
      </div>
      <div className="login-panel-footer"><span>GARAGEM / SISTEMA DE GESTÃO</span><span>01 — 06</span></div>
    </section>
    <section className="login-form-panel">
      <form className="login-card" onSubmit={submit}>
        <div className="login-heading"><h2>Acessar a garagem</h2><p>Entre com as credenciais da sua conta.</p></div>
        <label>Email<input type="email" name="email" autoComplete="username" placeholder="seu@email.com" value={credentials.email} onChange={event => setCredentials({ ...credentials, email: event.target.value })} required /></label>
        <label>Senha<input type="password" name="password" autoComplete="current-password" placeholder="Sua senha" value={credentials.password} onChange={event => setCredentials({ ...credentials, password: event.target.value })} required /></label>
        {error && <p className="form-error" role="alert">{error}</p>}
        <button className="button-primary login-submit" disabled={busy}>{busy ? 'Entrando…' : 'Entrar'}<ArrowRight size={17} aria-hidden="true" /></button>
        <p className="login-footnote">Acesso para usuários cadastrados na API.</p>
      </form>
    </section>
  </main>
}

function CarDialog({ dialog, onDismiss, onSave, onDelete, busy, error }) {
  const ref = useRef(null)
  const [form, setForm] = useState(() => dialog?.car ? {
    ...dialog.car,
    ano: String(dialog.car.ano),
    cavalosDePotencia: String(dialog.car.cavalosDePotencia),
  } : EMPTY_CAR)
  const [validation, setValidation] = useState('')

  useEffect(() => {
    if (!dialog) return
    const element = ref.current
    if (!element) return
    element.showModal()
    return () => { if (element.open) element.close() }
  }, [dialog])

  async function submit(event) {
    event.preventDefault()
    const year = Number(form.ano)
    const horsepower = Number(form.cavalosDePotencia)
    if (year < 1886 || year > CURRENT_YEAR + 2) {
      setValidation(`Informe um ano entre 1886 e ${CURRENT_YEAR + 2}.`)
      return
    }
    if (horsepower < 1 || horsepower > 9999) {
      setValidation('A potência deve estar entre 1 e 9999 cv.')
      return
    }
    setValidation('')
    await onSave({ ...form, ano: year, cavalosDePotencia: horsepower })
  }

  if (!dialog) return null
  return <dialog ref={ref} className="dialog" onCancel={event => { event.preventDefault(); if (!busy) onDismiss() }} aria-labelledby="dialog-title">
    {dialog.type === 'delete' ? <>
      <span className="dialog-icon danger"><Trash2 size={19} aria-hidden="true" /></span>
      <h2 id="dialog-title">Excluir carro</h2>
      <p><strong>{dialog.car.modelo}</strong> será removido da frota. Essa ação não pode ser desfeita.</p>
      <div className="dialog-actions"><button className="button-secondary" autoFocus onClick={onDismiss}>Manter carro</button><button className="button-danger" disabled={busy} onClick={() => onDelete(dialog.car)}>{busy ? 'Excluindo…' : 'Excluir carro'}</button></div>
    </> : <>
      <span className="dialog-icon"><CarFront size={20} aria-hidden="true" /></span>
      <h2 id="dialog-title">{dialog.car ? 'Editar carro' : 'Adicionar carro'}</h2>
      <p>{dialog.car ? 'Atualize os dados deste veículo.' : 'Informe os dados do veículo.'}</p>
      <form className="car-form" onSubmit={submit}>
        <label>Modelo<input autoFocus name="modelo" autoComplete="off" required value={form.modelo} onChange={event => setForm({ ...form, modelo: event.target.value })} placeholder="Ex.: Civic Touring" /></label>
        <div className="form-grid">
          <label>Fabricante<input name="fabricante" autoComplete="off" required value={form.fabricante} onChange={event => setForm({ ...form, fabricante: event.target.value })} placeholder="Honda" /></label>
          <label>País de origem<input name="pais" autoComplete="off" required value={form.pais} onChange={event => setForm({ ...form, pais: event.target.value })} placeholder="Japão" /></label>
          <label>Ano<input name="ano" type="number" min="1886" max={CURRENT_YEAR + 2} required value={form.ano} onChange={event => setForm({ ...form, ano: event.target.value })} placeholder="2024" /></label>
          <label>Cor<input name="cor" autoComplete="off" required value={form.cor} onChange={event => setForm({ ...form, cor: event.target.value })} placeholder="Grafite" /></label>
          <label className="full-field">Potência (cv)<input name="cavalosDePotencia" type="number" min="1" max="9999" required value={form.cavalosDePotencia} onChange={event => setForm({ ...form, cavalosDePotencia: event.target.value })} placeholder="180" /></label>
        </div>
        {(validation || error) && <p className="form-error" role="alert">{validation || error}</p>}
        <div className="dialog-actions"><button type="button" className="button-secondary" onClick={onDismiss}>Cancelar</button><button className="button-primary" disabled={busy}>{busy ? 'Salvando…' : dialog.car ? 'Salvar alterações' : 'Adicionar carro'}</button></div>
      </form>
    </>}
  </dialog>
}

function CarRecord({ car, onEdit, onDelete }) {
  return <article className="car-record">
    <div className="record-main"><span className="record-index" aria-hidden="true">#{String(car.id).padStart(3, '0')}</span><div><h3>{car.modelo}</h3><p>{car.fabricante} <span>·</span> {car.cor}</p></div></div>
    <dl className="record-specs"><div><dt>Ano</dt><dd>{car.ano}</dd></div><div><dt>Potência</dt><dd>{car.cavalosDePotencia} cv</dd></div><div><dt>Origem</dt><dd>{car.pais}</dd></div></dl>
    <div className="record-actions"><button className="button-secondary" onClick={() => onEdit(car)}>Editar</button><button className="button-danger-quiet" onClick={() => onDelete(car)}>Excluir</button></div>
  </article>
}

function App() {
  const [token, setToken] = useState(() => localStorage.getItem('cars-token'))
  const [profile, setProfile] = useState(null)
  const [cars, setCars] = useState([])
  const [page, setPage] = useState(0)
  const [hasNext, setHasNext] = useState(false)
  const [filters, setFilters] = useState(EMPTY_FILTERS)
  const [query, setQuery] = useState(EMPTY_FILTERS)
  const [busy, setBusy] = useState(false)
  const [apiState, setApiState] = useState('checking')
  const [updatedAt, setUpdatedAt] = useState(null)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const [dialog, setDialog] = useState(null)

  const isSearching = Object.values(query).some(Boolean)
  const apiLabel = apiState === 'ready' ? 'API disponível' : apiState === 'error' ? 'API indisponível' : 'Verificando API'

  useEffect(() => {
    if (!token) return
    let active = true
    request('/api/usuarios/my-profile', { headers: { Authorization: `Bearer ${token}` } })
      .then(data => { if (active) setProfile(data) })
      .catch(() => { if (active) signOut() })
    return () => { active = false }
  }, [token])

  useEffect(() => {
    if (!token) return
    let active = true
    async function load() {
      setBusy(true)
      setError('')
      try {
        let data
        if (isSearching) {
          const headers = Object.fromEntries(Object.entries(query).filter(([, value]) => value).map(([key, value]) => [key, normalizeSearch(value)]))
          data = await request('/api/carros/search', { headers: { ...headers, Authorization: `Bearer ${token}` } })
          if (active) setHasNext(false)
        } else {
          data = await request('/api/carros', { headers: { page: String(page), size: String(PAGE_SIZE), Authorization: `Bearer ${token}` } })
          if (active) setHasNext(data.length === PAGE_SIZE)
        }
        if (active) {
          setCars(data)
          setApiState('ready')
          setUpdatedAt(new Date())
        }
      } catch (err) {
        if (active) { setError(err.message || 'Não foi possível carregar os carros.'); setApiState('error') }
      } finally {
        if (active) setBusy(false)
      }
    }
    load()
    return () => { active = false }
  }, [token, page, query, isSearching])

  function signOut() {
    localStorage.removeItem('cars-token')
    setToken(null); setProfile(null); setCars([])
  }

  function login(tokenValue) {
    localStorage.setItem('cars-token', tokenValue)
    setToken(tokenValue)
  }

  async function reloadFirstPage() {
    try {
      const data = await request('/api/carros', { headers: { page: '0', size: String(PAGE_SIZE), Authorization: `Bearer ${token}` } })
      setCars(data); setHasNext(data.length === PAGE_SIZE); setApiState('ready'); setUpdatedAt(new Date())
    } catch (err) { setError(err.message); setApiState('error') }
  }

  async function saveCar(payload) {
    setBusy(true); setError('')
    try {
      const editing = Boolean(dialog.car)
      await request(editing ? `/api/carros/${dialog.car.id}` : '/api/carros', {
        method: editing ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(payload),
      })
      setDialog(null)
      setNotice(editing ? 'Alterações salvas.' : 'Carro adicionado à frota.')
      setPage(0); setQuery(EMPTY_FILTERS); setFilters(EMPTY_FILTERS)
      window.setTimeout(() => setNotice(''), 3000)
      if (page === 0 && !isSearching) await reloadFirstPage()
    } catch (err) { setError(err.message || 'Não foi possível salvar este carro.') }
    finally { setBusy(false) }
  }

  async function deleteCar(car) {
    setBusy(true); setError('')
    try {
      await request(`/api/carros/${car.id}`, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } })
      setDialog(null); setNotice(`${car.modelo} foi removido.`)
      window.setTimeout(() => setNotice(''), 3000)
      if (isSearching) setQuery({ ...query }); else await reloadFirstPage()
    } catch (err) { setError(err.message || 'Não foi possível excluir este carro.') }
    finally { setBusy(false) }
  }

  async function exportCsv() {
    setError('')
    try {
      const response = await fetch(`${API}/api/carros/export-cars`, { headers: { Authorization: `Bearer ${token}` } })
      if (!response.ok) throw new Error(`Falha ao exportar (${response.status}).`)
      const blob = await response.blob()
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url; link.download = 'carros.csv'; link.click(); URL.revokeObjectURL(url)
    } catch (err) { setError(err.message || 'Não foi possível exportar o CSV.') }
  }

  function submitSearch(event) {
    event.preventDefault()
    setPage(0)
    setQuery(Object.fromEntries(Object.entries(filters).map(([key, value]) => [key, value.trim()])))
  }

  if (!token) return <LoginPage onLogin={login} />

  return <div className="app-shell" id="inicio">
    <header className="app-header"><Brand compact /><div className="header-account"><span className={`api-state api-${apiState}`}><span aria-hidden="true" />{apiLabel}</span><span className="account-name">{profile?.nome || 'Conta'}</span><button className="sign-out" onClick={signOut}><LogOut size={16} aria-hidden="true"/><span>Sair</span></button></div></header>
    <main className="content">
      <div className="page-heading"><div><h1>Frota</h1><p>Consulte e mantenha os dados dos veículos.</p></div><button className="button-primary" onClick={() => { setError(''); setDialog({ type: 'edit', car: null }) }}><Plus size={17} aria-hidden="true"/>Adicionar carro</button></div>
      <div className="list-meta"><span>{cars.length} {cars.length === 1 ? 'carro' : 'carros'} nesta página{isSearching ? ' · resultado da busca' : ` · página ${page + 1}`}</span><span>{updatedAt ? `Atualizado às ${updatedAt.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}` : busy ? 'Carregando…' : 'Aguardando consulta'}</span></div>
      <section className="fleet-section" aria-labelledby="fleet-title">
        <div className="section-heading"><div><h2 id="fleet-title">Veículos</h2><p>Busque por modelo, fabricante ou país.</p></div><button className="button-secondary export-button" onClick={exportCsv}><Download size={15} aria-hidden="true"/><span>Exportar CSV</span></button></div>
        <form className="filter-bar" onSubmit={submitSearch}>
          <label className="search-field"><Search size={17} aria-hidden="true"/><span className="sr-only">Modelo</span><input name="modelo" placeholder="Modelo" value={filters.modelo} onChange={event => setFilters({ ...filters, modelo: event.target.value })} /></label>
          <label className="filter-field"><SlidersHorizontal size={15} aria-hidden="true"/><span className="sr-only">Fabricante</span><input name="fabricante" placeholder="Fabricante" value={filters.fabricante} onChange={event => setFilters({ ...filters, fabricante: event.target.value })} /></label>
          <label className="filter-field"><span className="sr-only">País</span><input name="pais" placeholder="País" value={filters.pais} onChange={event => setFilters({ ...filters, pais: event.target.value })} /></label>
          <button className="button-search" type="submit">Buscar</button>
          {isSearching && <button type="button" className="clear-search" onClick={() => { setFilters(EMPTY_FILTERS); setQuery(EMPTY_FILTERS); setPage(0) }}>Limpar</button>}
        </form>
        {notice && <div className="notice" role="status"><Check size={16} aria-hidden="true"/>{notice}<button onClick={() => setNotice('')} aria-label="Fechar aviso"><X size={15}/></button></div>}
        {error && <div className="error-banner" role="alert"><span>{error}</span><button onClick={() => setError('')} aria-label="Fechar erro"><X size={15}/></button></div>}
        {busy && cars.length === 0 ? <div className="list-loading" role="status"><span className="spinner"/>Carregando veículos…</div> : cars.length ? <>
          <div className="table-wrap"><table><thead><tr><th scope="col">VEÍCULO</th><th scope="col">FABRICANTE</th><th scope="col">ORIGEM</th><th scope="col">ANO</th><th scope="col">POTÊNCIA</th><th scope="col"><span className="sr-only">Ações</span></th></tr></thead><tbody>{cars.map(car => <tr key={car.id}><td><div className="car-cell"><span className="record-index">#{String(car.id).padStart(3, '0')}</span><span><strong>{car.modelo}</strong><small>{car.cor}</small></span></div></td><td className="manufacturer">{car.fabricante}</td><td>{car.pais}</td><td className="numeric-cell">{car.ano}</td><td className="numeric-cell">{car.cavalosDePotencia} cv</td><td><div className="row-actions"><button className="button-secondary" onClick={() => { setError(''); setDialog({ type: 'edit', car }) }}>Editar</button><button className="button-danger-quiet" onClick={() => { setError(''); setDialog({ type: 'delete', car }) }}>Excluir</button></div></td></tr>)}</tbody></table></div>
          <div className="mobile-records">{cars.map(car => <CarRecord key={car.id} car={car} onEdit={item => { setError(''); setDialog({ type: 'edit', car: item }) }} onDelete={item => { setError(''); setDialog({ type: 'delete', car: item }) }} />)}</div>
        </> : <div className="empty-state"><span className="empty-icon"><CarFront size={22} aria-hidden="true"/></span><strong>{isSearching ? 'Nenhum carro encontrado' : 'Nenhum carro cadastrado'}</strong><p>{isSearching ? 'Confira os filtros e tente outra busca.' : 'Adicione um carro para começar a montar o inventário.'}</p>{!isSearching && <button className="button-secondary" onClick={() => setDialog({ type: 'edit', car: null })}><Plus size={15} aria-hidden="true"/>Adicionar carro</button>}</div>}
        <div className="table-footer"><span>{isSearching ? `${cars.length} resultado${cars.length === 1 ? '' : 's'}` : `Página ${page + 1}`}</span><div className="pagination"><button disabled={page === 0 || isSearching || busy} onClick={() => setPage(page - 1)} aria-label="Página anterior"><ArrowLeft size={16}/></button><span>{page + 1}</span><button disabled={!hasNext || isSearching || busy} onClick={() => setPage(page + 1)} aria-label="Próxima página"><ArrowRight size={16}/></button></div></div>
      </section>
    </main>
    <CarDialog key={dialog ? `${dialog.type}-${dialog.car?.id ?? 'new'}` : 'closed'} dialog={dialog} onDismiss={() => setDialog(null)} onSave={saveCar} onDelete={deleteCar} busy={busy} error={error} />
  </div>
}

export default App
