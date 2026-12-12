import { useEffect, useMemo, useState } from 'react'
import { BrowserRouter, Link, NavLink, Route, Routes, useNavigate, useParams } from 'react-router-dom'
import {
  ArrowLeft, ArrowRight, BatteryCharging, CalendarDays, Car, Check, ChevronDown,
  Gauge, Leaf, LayoutDashboard, LogOut, Menu, MessageCircle, Search, ShieldCheck,
  ShoppingBag, Sparkles, Trophy, UserRound, X, Zap, Download
} from 'lucide-react'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { jsPDF } from 'jspdf'

const API = (
  import.meta.env.VITE_API_URL ||
  (import.meta.env.DEV ? 'http://127.0.0.1:8000' : '')
).replace(/\/$/, '')

async function api(path, options = {}) {
  const token = localStorage.getItem('ev_token')
  const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) }
  if (token) headers.Authorization = `Bearer ${token}`
  const response = await fetch(`${API}${path}`, { ...options, headers })
  if (!response.ok) {
    const body = await response.json().catch(() => ({ detail: 'Request failed' }))
    throw new Error(body.detail || 'Request failed')
  }
  if (response.status === 204) return null
  return response.json()
}

function useAuth() {
  const [auth, setAuth] = useState(() => {
    try { return JSON.parse(localStorage.getItem('ev_auth')) } catch { return null }
  })
  const login = (data) => {
    localStorage.setItem('ev_token', data.access_token)
    const value = { name: data.name, role: data.role }
    localStorage.setItem('ev_auth', JSON.stringify(value))
    setAuth(value)
  }
  const logout = () => {
    localStorage.removeItem('ev_token')
    localStorage.removeItem('ev_auth')
    setAuth(null)
  }
  return { auth, login, logout }
}

function Header({ auth, logout }) {
  const [open, setOpen] = useState(false)
  const links = [
    ['/', 'Home'],
    ['/bikes', 'Explore Bikes'],
    ['/compare', 'Compare'],
    ['/test-ride', 'Test Ride'],
  ]
  return (
    <header className="sticky top-0 z-40 border-b border-white/70 bg-white/95 backdrop-blur">
      <div className="container-wide flex h-20 items-center justify-between">
        <Link to="/" className="flex items-center gap-3">
          <div className="grid h-11 w-11 place-items-center rounded-full bg-[#12382a] text-[#c9f269]"><Zap size={21} fill="currentColor" /></div>
          <div>
            <div className="text-lg font-black leading-none tracking-tight text-[#12382a]">VOLTERRA</div>
            <div className="mt-1 text-[10px] font-bold uppercase tracking-[0.22em] text-[#6d7c74]">Electric Mobility</div>
          </div>
        </Link>
        <nav className="hidden items-center gap-8 lg:flex">
          {links.map(([to, label]) => (
            <NavLink key={to} to={to} className={({ isActive }) => `text-sm font-bold ${isActive ? 'text-[#1f9d63]' : 'text-[#53635a] hover:text-[#12382a]'}`}>{label}</NavLink>
          ))}
        </nav>
        <div className="hidden items-center gap-3 lg:flex">
          {auth ? (
            <button className="btn-dark" onClick={logout}><LogOut size={17}/> {auth.name}</button>
          ) : (
            <Link className="btn-dark" to="/login"><UserRound size={17} /> Sign in</Link>
          )}
        </div>
        <button className="grid h-10 w-10 place-items-center rounded-full border border-[#dde5df] lg:hidden" onClick={() => setOpen(!open)} aria-label="Toggle menu">
          {open ? <X /> : <Menu />}
        </button>
      </div>
      {open && (
        <div className="border-t border-[#edf0ec] bg-white px-6 py-5 lg:hidden">
          <div className="flex flex-col gap-4">
            {links.map(([to, label]) => <Link key={to} to={to} onClick={() => setOpen(false)} className="font-bold text-[#53635a]">{label}</Link>)}
            {auth
              ? <button onClick={logout} className="btn-dark self-start">Sign out</button>
              : <Link to="/login" className="btn-dark self-start">Sign in</Link>}
          </div>
        </div>
      )}
    </header>
  )
}

function Footer() {
  return (
    <footer className="mt-20 bg-[#12382a] text-white">
      <div className="container-wide grid gap-10 py-14 md:grid-cols-4">
        <div><div className="flex items-center gap-3"><Zap className="text-[#c9f269]" fill="currentColor" /><b>VOLTERRA</b></div><p className="mt-5 max-w-xs text-sm leading-7 text-white/65">Premium electric mobility, expert guidance and a showroom experience built around you.</p></div>
        <div><b>Discover</b><div className="mt-5 flex flex-col gap-3 text-sm text-white/65"><Link to="/bikes">All bikes</Link><Link to="/compare">Compare models</Link><Link to="/test-ride">Book test ride</Link></div></div>
        <div><b>Support</b><div className="mt-5 flex flex-col gap-3 text-sm text-white/65"><a href="#contact">Customer enquiry</a><span>Warranty & service</span><span>Charging guidance</span></div></div>
        <div><b>Showroom</b><p className="mt-5 text-sm leading-7 text-white/65">Mon–Sat: 9:00 AM–7:00 PM<br />Sun: 10:00 AM–5:00 PM</p></div>
      </div>
    </footer>
  )
}

function Loading() {
  return <div className="grid min-h-[50vh] place-items-center"><div className="h-10 w-10 animate-spin rounded-full border-4 border-[#dce7df] border-t-[#1f9d63]" /></div>
}

function ErrorBox({ message }) {
  return <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">{message}</div>
}

function BikeCard({ bike, compare, toggleCompare }) {
  return (
    <article className="bike-card card overflow-hidden">
      <Link to={`/bikes/${bike.id}`} className="block">
        <div className="relative h-56 overflow-hidden bg-[#edf3ed]">
          <img className="bike-image h-full w-full object-cover" src={bike.image_url} alt={`${bike.brand.name} ${bike.name}`} />
          {bike.is_featured && <span className="absolute left-4 top-4 rounded-full bg-[#d4af37] px-3 py-1 text-xs font-black text-[#090b0a]">FEATURED</span>}
        </div>
      </Link>
      <div className="p-5">
        <div className="text-xs font-black uppercase tracking-[0.16em] text-[#1f9d63]">{bike.brand.name}</div>
        <Link to={`/bikes/${bike.id}`}><h3 className="mt-1 text-xl font-black text-[#173528]">{bike.name}</h3></Link>
        <div className="mt-5 grid grid-cols-3 gap-2 border-y border-[#edf0ec] py-4 text-center">
          <div><BatteryCharging className="mx-auto text-[#1f9d63]" size={18}/><b className="mt-1 block text-sm">{bike.range_km} km</b><span className="text-[11px] text-[#7b8981]">Range</span></div>
          <div className="border-x border-[#edf0ec]"><Zap className="mx-auto text-[#1f9d63]" size={18}/><b className="mt-1 block text-sm">{bike.battery_kwh} kWh</b><span className="text-[11px] text-[#7b8981]">Battery</span></div>
          <div><Gauge className="mx-auto text-[#1f9d63]" size={18}/><b className="mt-1 block text-sm">{bike.top_speed} km/h</b><span className="text-[11px] text-[#7b8981]">Top speed</span></div>
        </div>
        <div className="mt-5 flex items-end justify-between">
          <div><span className="text-xs text-[#7b8981]">Starting from</span><div className="text-lg font-black text-[#173528]">₹{bike.price.toLocaleString('en-IN')}</div></div>
          <button onClick={() => toggleCompare(bike)} className={`grid h-10 w-10 place-items-center rounded-full border ${compare ? 'border-[#1f9d63] bg-[#1f9d63] text-white' : 'border-[#dde5df] text-[#173528]'}`} title="Add to compare">{compare ? <Check size={18}/> : <ShoppingBag size={18}/>}</button>
        </div>
      </div>
    </article>
  )
}

function HomePage() {
  const [bikes, setBikes] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  useEffect(() => { api('/api/bikes').then(setBikes).catch(e => setError(e.message)).finally(() => setLoading(false)) }, [])
  return (
    <main>
      <section className="hero-grid overflow-hidden">
        <div className="container-wide grid min-h-[620px] items-center gap-12 py-12 lg:grid-cols-[52%_48%]">
          <div>
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-[#d4af37]/40 bg-[#111411] px-4 py-2 text-xs font-black uppercase tracking-[0.14em] text-[#e5c76b]"><Leaf size={15} className="text-[#d4af37]"/> The future is electric</div>
            <h1 className="max-w-2xl text-5xl font-black leading-[1.02] tracking-[-0.045em] text-[#12382a] md:text-7xl">Ride beyond<br/><span className="text-[#1f9d63]">limits.</span></h1>
            <p className="mt-7 max-w-xl text-lg leading-8 text-[#617168]">Discover high-performance EV motorcycles and scooters engineered for an extraordinary everyday drive.</p>
            <div className="mt-9 flex flex-wrap gap-3">
              <Link className="btn-primary px-7 py-4" to="/bikes">Explore the collection <ArrowRight size={18}/></Link>
              <Link className="btn-outline px-7 py-4" to="/test-ride"><CalendarDays size={18}/> Book a test ride</Link>
            </div>
            <div className="mt-12 flex gap-8">
              <div><b className="text-2xl text-[#12382a]">150+</b><div className="text-xs text-[#77867e]">km average range</div></div>
              <div className="border-l border-[#d6e1d8] pl-8"><b className="text-2xl text-[#12382a]">15 min</b><div className="text-xs text-[#77867e]">quick charge boost</div></div>
            </div>
          </div>
          <div className="relative">
            <div className="absolute -right-16 top-10 h-72 w-72 rounded-full border-[54px] border-[#c9f269]/25" />
            {bikes[0] ? <img src={bikes[0].image_url} alt={bikes[0].name} className="relative h-[470px] w-full rounded-[32px] object-cover shadow-2xl" /> : <div className="h-[470px] rounded-[32px] bg-white/50" />}
            {bikes[0] && <div className="absolute bottom-6 left-6 rounded-2xl border border-[#d4af37]/30 bg-[#111411]/95 p-4 shadow-xl"><div className="text-xs font-bold uppercase tracking-wider text-[#d4af37]">Featured</div><b className="text-[#f5f1e8]">{bikes[0].brand.name} {bikes[0].name}</b></div>}
          </div>
        </div>
      </section>
      <section className="py-20">
        <div className="container-wide">
          <div className="flex items-end justify-between"><div><div className="text-xs font-black uppercase tracking-[0.18em] text-[#1f9d63]">Our collection</div><h2 className="mt-3 text-4xl font-black tracking-tight text-[#12382a]">Choose your next ride</h2></div><Link className="hidden items-center gap-2 font-black text-[#1f9d63] sm:flex" to="/bikes">View all <ArrowRight size={17}/></Link></div>
          {error && <div className="mt-8"><ErrorBox message={error}/></div>}
          {loading ? <Loading/> : <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-4">{bikes.slice(0,4).map(bike => <BikeCard key={bike.id} bike={bike} compare={false} toggleCompare={()=>{}}/>)}</div>}
        </div>
      </section>
      <section className="bg-[#12382a] py-16 text-white"><div className="container-wide grid gap-8 md:grid-cols-3">{[[ShieldCheck,'Built to protect','Comprehensive warranty and trusted service'],[BatteryCharging,'Charge smarter','Clear range and charging guidance'],[Trophy,'Premium experience','Expert support from selection to delivery']].map(([Icon,title,text]) => <div key={title} className="flex gap-4"><div className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-[#c9f269] text-[#12382a]"><Icon/></div><div><b>{title}</b><p className="mt-2 text-sm text-white/65">{text}</p></div></div>)}</div></section>
    </main>
  )
}

function BikeList() {
  const [bikes, setBikes] = useState([])
  const [brands, setBrands] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [brand, setBrand] = useState('')
  const [maxPrice, setMaxPrice] = useState('')
  const [compareIds, setCompareIds] = useState(() => JSON.parse(localStorage.getItem('ev_compare') || '[]'))

  useEffect(() => {
    Promise.all([api('/api/bikes'), api('/api/brands')]).then(([b, br]) => { setBikes(b); setBrands(br) }).catch(e => setError(e.message)).finally(() => setLoading(false))
  }, [])
  useEffect(() => localStorage.setItem('ev_compare', JSON.stringify(compareIds)), [compareIds])
  const filtered = useMemo(() => bikes.filter(b =>
    (!search || `${b.brand.name} ${b.name}`.toLowerCase().includes(search.toLowerCase())) &&
    (!brand || b.brand.name === brand) &&
    (!maxPrice || b.price <= Number(maxPrice))
  ), [bikes, search, brand, maxPrice])
  const toggle = bike => setCompareIds(ids => ids.includes(bike.id) ? ids.filter(id => id !== bike.id) : ids.length < 3 ? [...ids, bike.id] : ids)
  return (
    <main className="py-14">
      <div className="container-wide">
        <div className="text-xs font-black uppercase tracking-[0.18em] text-[#1f9d63]">EV collection</div>
        <h1 className="mt-3 text-4xl font-black text-[#12382a] md:text-5xl">Find your perfect ride</h1>
        <div className="mt-8 grid gap-3 rounded-2xl border border-[#d4af37]/15 bg-[#111411] p-3 md:grid-cols-[1fr_220px_220px]">
          <div className="flex h-12 items-center gap-3 rounded-xl border border-[#d4af37]/16 bg-[#151815] px-4 focus-within:border-[#d4af37] focus-within:ring-3 focus-within:ring-[#d4af37]/10">
            <Search className="shrink-0 text-[#d4af37]" size={18}/>
            <input className="min-w-0 flex-1 bg-transparent text-sm text-[#f5f1e8] outline-none placeholder:text-[#85887f]" value={search} onChange={e => setSearch(e.target.value)} placeholder="Search by model or brand"/>
          </div>
          <select className="field" value={brand} onChange={e => setBrand(e.target.value)}><option value="">All brands</option>{brands.map(b => <option key={b.id}>{b.name}</option>)}</select>
          <select className="field" value={maxPrice} onChange={e => setMaxPrice(e.target.value)}><option value="">Any budget</option><option value="150000">Under ₹1.5 lakh</option><option value="200000">Under ₹2 lakh</option><option value="350000">Under ₹3.5 lakh</option></select>
        </div>
        {error && <div className="mt-6"><ErrorBox message={error}/></div>}
        {loading ? <Loading/> : <><div className="mt-5 text-sm text-[#758278]">{filtered.length} model{filtered.length !== 1 ? 's' : ''} available</div><div className="mt-5 grid gap-6 md:grid-cols-2 lg:grid-cols-3">{filtered.map(bike => <BikeCard key={bike.id} bike={bike} compare={compareIds.includes(bike.id)} toggleCompare={toggle}/>)}</div></>}
        {compareIds.length > 0 && <Link className="btn-dark fixed bottom-6 right-6 z-30 shadow-2xl" to="/compare">Compare ({compareIds.length}) <ArrowRight size={17}/></Link>}
      </div>
    </main>
  )
}

function BikeDetail() {
  const { id } = useParams()
  const [bike, setBike] = useState(null)
  const [error, setError] = useState('')
  useEffect(() => { api(`/api/bikes/${id}`).then(setBike).catch(e => setError(e.message)) }, [id])
  if (error) return <div className="container-wide py-20"><ErrorBox message={error}/></div>
  if (!bike) return <Loading/>
  return (
    <main className="py-14">
      <div className="container-wide">
        <Link to="/bikes" className="mb-6 inline-flex items-center gap-2 text-sm font-bold text-[#68786f]"><ArrowLeft size={16}/> Back to collection</Link>
        <div className="grid gap-10 lg:grid-cols-2">
          <div className="overflow-hidden rounded-[28px] bg-[#edf3ed]"><img className="h-[520px] w-full object-cover" src={bike.image_url} alt={`${bike.brand.name} ${bike.name}`}/></div>
          <div className="py-4">
            <div className="text-xs font-black uppercase tracking-[0.18em] text-[#1f9d63]">{bike.brand.name}</div>
            <h1 className="mt-2 text-5xl font-black text-[#12382a]">{bike.name}</h1>
            <p className="mt-5 leading-7 text-[#68786f]">{bike.description}</p>
            <div className="mt-8 grid grid-cols-2 gap-3">
              {[['Range',`${bike.range_km} km`],[ 'Battery',`${bike.battery_kwh} kWh`],['Charging',bike.charging_time],['Top speed',`${bike.top_speed} km/h`],['Warranty',bike.warranty],['Stock',`${bike.stock} available`]].map(([label,value]) => <div className="card p-4" key={label}><div className="text-xs text-[#7b8981]">{label}</div><b className="mt-1 block text-[#173528]">{value}</b></div>)}
            </div>
            <div className="mt-8 flex items-end justify-between border-t border-[#e5ebe6] pt-7"><div><div className="text-sm text-[#7b8981]">Starting from</div><div className="text-3xl font-black text-[#12382a]">₹{bike.price.toLocaleString('en-IN')}</div></div><Link className="btn-primary px-7" to="/test-ride">Book test ride <CalendarDays size={18}/></Link></div>
          </div>
        </div>
      </div>
    </main>
  )
}

function ComparePage() {
  const [bikes, setBikes] = useState([])
  const [all, setAll] = useState([])
  const [error, setError] = useState('')
  useEffect(() => {
    api('/api/bikes').then(data => {
      setAll(data)
      const ids = JSON.parse(localStorage.getItem('ev_compare') || '[]')
      setBikes(ids.length ? data.filter(b => ids.includes(b.id)) : data.slice(0,2))
    }).catch(e => setError(e.message))
  }, [])
  const rows = [
    ['Price', b => `₹${b.price.toLocaleString('en-IN')}`],
    ['Range', b => `${b.range_km} km`],
    ['Battery', b => `${b.battery_kwh} kWh`],
    ['Charging', b => b.charging_time],
    ['Top speed', b => `${b.top_speed} km/h`],
    ['Warranty', b => b.warranty],
  ]
  return (
    <main className="py-14"><div className="container-wide"><h1 className="text-4xl font-black text-[#12382a]">Compare EV models</h1>{error && <div className="mt-6"><ErrorBox message={error}/></div>}<div className="mt-8 grid gap-3 md:grid-cols-3">{bikes.map((bike,index) => <div className="card p-4" key={bike.id}><select className="field" value={bike.id} onChange={e => setBikes(prev => prev.map((b,i) => i === index ? all.find(x => x.id === Number(e.target.value)) : b))}>{all.map(b => <option key={b.id} value={b.id}>{b.brand.name} {b.name}</option>)}</select><img className="mt-4 h-44 w-full rounded-xl object-cover" src={bike.image_url} alt={bike.name}/></div>)}</div>{bikes.length > 0 && <div className="card mt-6 overflow-x-auto"><table className="w-full min-w-[650px] text-left"><tbody>{rows.map(([label,get]) => <tr key={label} className="border-b border-[#edf0ec] last:border-0"><th className="w-40 p-5 text-sm text-[#748278]">{label}</th>{bikes.map(b => <td className="p-5 font-black text-[#173528]" key={b.id}>{get(b)}</td>)}</tr>)}</tbody></table></div>}</div></main>
  )
}

function TestRidePage() {
  const [bikes,setBikes]=useState([])
  const [showrooms,setShowrooms]=useState([])
  const [sent,setSent]=useState(false)
  const [error,setError]=useState('')
  useEffect(() => {
    Promise.all([api('/api/bikes'), api('/api/showrooms')])
      .then(([bikeData, showroomData]) => {
        setBikes(bikeData)
        setShowrooms(showroomData)
      })
      .catch(e => setError(e.message))
  }, [])
  async function submit(e) {
    e.preventDefault()
    setError('')
    const data=new FormData(e.currentTarget)
    try {
      await api('/api/test-rides',{method:'POST',body:JSON.stringify({name:data.get('name'),email:data.get('email'),phone:data.get('phone'),bike_id:Number(data.get('bike')),preferred_date:new Date(data.get('date')).toISOString(),showroom_location:data.get('location'),purchase_purpose:data.get('purpose')})})
      setSent(true)
      e.currentTarget.reset()
    } catch(err) { setError(err.message) }
  }
  if(sent) return <main className="grid min-h-[70vh] place-items-center py-16"><div className="container-wide text-center"><div className="mx-auto grid h-20 w-20 place-items-center rounded-full bg-[#e9f7ef] text-[#1f9d63]"><Check size={36}/></div><h1 className="mt-6 text-4xl font-black text-[#12382a]">Test ride requested</h1><p className="mt-3 text-[#68786f]">Our showroom team will contact you to confirm the schedule.</p><button className="btn-primary mt-7" onClick={()=>setSent(false)}>Book another ride</button></div></main>
  return (
    <main className="py-14">
      <div className="container-wide grid gap-10 lg:grid-cols-[1fr_420px]">
        <div>
          <div className="text-xs font-black uppercase tracking-[0.18em] text-[#1f9d63]">Experience the difference</div>
          <h1 className="mt-3 text-5xl font-black text-[#12382a]">Book a test ride</h1>
          <p className="mt-4 max-w-xl text-[#68786f]">Choose a bike and preferred showroom. A showroom advisor will confirm the appointment.</p>
          <form className="card mt-8 grid gap-5 p-6 md:grid-cols-2" onSubmit={submit}>
            <input className="field" name="name" required placeholder="Full name"/>
            <input className="field" name="email" type="email" required placeholder="Email address"/>
            <input className="field" name="phone" required placeholder="Phone number"/>
            <select className="field" name="bike" required>
              <option value="">Choose a bike</option>
              {bikes.map(b => <option key={b.id} value={b.id}>{b.brand.name} {b.name}</option>)}
            </select>
            <input className="field" name="date" type="datetime-local" required/>
            <select className="field" name="location" required>
              <option value="">Choose a city or showroom</option>
              {showrooms.map(showroom =>
                <option key={showroom.id} value={`${showroom.city} - ${showroom.name} - ${showroom.address}`}>
                  {showroom.city} - {showroom.name}
                </option>
              )}
            </select>
            <select className="field" name="purpose" required>
              <option value="">Purpose of bike purchase</option>
              <option value="Daily commute">Daily commute</option>
              <option value="Office travel">Office travel</option>
              <option value="Long distance travel">Long distance travel</option>
              <option value="Delivery or commercial use">Delivery or commercial use</option>
              <option value="Eco-friendly lifestyle">Eco-friendly lifestyle</option>
              <option value="Performance and leisure">Performance and leisure</option>
              <option value="Family use">Family use</option>
              <option value="Ladies - lightweight daily commute">Ladies - lightweight daily commute</option>
              <option value="Ladies - family and household use">Ladies - family and household use</option>
              <option value="Ladies - office or college travel">Ladies - office or college travel</option>
              <option value="Ladies - comfortable city ride">Ladies - comfortable city ride</option>
              <option value="Ladies - delivery or commercial use">Ladies - delivery or commercial use</option>
              <option value="Other">Other</option>
            </select>
            {error && <div className="md:col-span-2"><ErrorBox message={error}/></div>}
            <button className="btn-primary md:col-span-2" type="submit">Confirm test ride <ArrowRight size={18}/></button>
          </form>
        </div>
        <aside className="card h-fit p-7">
          <Sparkles className="text-[#1f9d63]"/>
          <h2 className="mt-4 text-2xl font-black text-[#12382a]">What to expect</h2>
          <ul className="mt-5 space-y-4 text-sm text-[#68786f]">
            {['A 20-minute guided ride','Battery and range consultation','Flexible demo routes','No purchase obligation'].map(x =>
              <li className="flex gap-3" key={x}><Check className="shrink-0 text-[#1f9d63]" size={18}/>{x}</li>
            )}
          </ul>
        </aside>
      </div>
    </main>
  )
}

function LoginPage({ authContext }) {
  const [register,setRegister]=useState(false)
  const [error,setError]=useState('')
  const [loading,setLoading]=useState(false)
  const navigate=useNavigate()
  async function submit(e) {
    e.preventDefault();setLoading(true);setError('')
    const data=new FormData(e.currentTarget)
    const payload={email:data.get('email'),password:data.get('password')}
    if(register) payload.name=data.get('name')
    try {
      const result=await api(register?'/api/auth/register':'/api/auth/login',{method:'POST',body:JSON.stringify(payload)})
      authContext.login(result)
      navigate(result.role==='admin'?'/admin':'/dashboard')
    } catch(err) { setError(err.message) } finally { setLoading(false) }
  }
  return (
    <main className="min-h-[calc(100vh-80px)] bg-[#090b0a] py-8 md:py-12">
      <div className="container-wide">
        <div className="mx-auto grid max-w-5xl overflow-hidden rounded-[28px] border border-[#d4af37]/15 bg-[#111411] shadow-[0_30px_80px_rgba(0,0,0,.45)] lg:grid-cols-[1.05fr_.95fr]">
          <section className="relative hidden min-h-[620px] overflow-hidden lg:block">
            <img
              src="https://images.unsplash.com/photo-1558981806-ec527fa84c39?auto=format&fit=crop&w=1200&q=85"
              alt="Premium electric motorcycle"
              className="absolute inset-0 h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#090b0a] via-[#090b0a]/45 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 p-10">
              <div className="mb-5 grid h-12 w-12 place-items-center rounded-full border border-[#d4af37]/40 bg-[#090b0a]/75 text-[#e5c76b]">
                <Zap size={24} fill="currentColor" />
              </div>
              <div className="text-xs font-black uppercase tracking-[0.2em] text-[#d4af37]">Volterra membership</div>
              <h2 className="mt-3 max-w-md text-4xl font-black leading-tight text-white">Your next electric ride starts here.</h2>
              <p className="mt-4 max-w-sm text-sm leading-7 text-white/70">Save favourites, compare models and manage your test rides in one place.</p>
            </div>
          </section>

          <section className="flex min-h-[620px] items-center px-6 py-10 sm:px-10 md:px-14">
            <div className="w-full">
              <div className="grid h-12 w-12 place-items-center rounded-full border border-[#d4af37]/30 bg-[#090b0a] text-[#e5c76b] lg:hidden">
                <Zap size={22} fill="currentColor" />
              </div>
              <div className="mt-6 text-xs font-black uppercase tracking-[0.18em] text-[#d4af37]">
                {register ? 'Join Volterra' : 'Member access'}
              </div>
              <h1 className="mt-3 text-4xl font-black text-[#f5f1e8]">{register ? 'Create account' : 'Welcome back'}</h1>
              <p className="mt-3 text-sm leading-6 text-[#aaa99f]">
                {register ? 'Create your account to explore and book premium EV experiences.' : 'Sign in to manage your showroom experience.'}
              </p>

              <form className="mt-8 space-y-4" onSubmit={submit}>
                {register && (
                  <div>
                    <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-[#aaa99f]" htmlFor="login-name">Full name</label>
                    <input id="login-name" className="field" name="name" required placeholder="Enter your full name" />
                  </div>
                )}
                <div>
                  <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-[#aaa99f]" htmlFor="login-email">Email address</label>
                  <input id="login-email" className="field" name="email" type="email" required placeholder="you@example.com" />
                </div>
                <div>
                  <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-[#aaa99f]" htmlFor="login-password">Password</label>
                  <input id="login-password" className="field" name="password" type="password" required placeholder="Enter your password" />
                </div>
                {error && <ErrorBox message={error} />}
                <button className="btn-primary w-full py-3.5" disabled={loading}>
                  {loading ? 'Please wait...' : register ? 'Create account' : 'Sign in'}
                  {!loading && <ArrowRight size={18} />}
                </button>
              </form>

              <button
                className="mt-6 w-full text-sm font-bold text-[#d4af37] transition-colors hover:text-[#e5c76b]"
                onClick={() => setRegister(!register)}
              >
                {register ? 'Already have an account? Sign in' : 'New customer? Create an account'}
              </button>

              {!register && (
                <div className="mt-6 rounded-2xl border border-[#d4af37]/12 bg-[#090b0a] p-4">
                  <div className="text-[10px] font-black uppercase tracking-[0.16em] text-[#d4af37]">Demo administrator</div>
                  <div className="mt-2 text-xs leading-5 text-[#aaa99f]">
                    <b className="text-[#f5f1e8]">admin@evshowroom.ai</b><br />
                    <b className="text-[#f5f1e8]">Admin@123</b>
                  </div>
                </div>
              )}
            </div>
          </section>
        </div>
      </div>
    </main>
  )
}

function Enquiry() {
  const [sent,setSent]=useState(false)
  const [error,setError]=useState('')
  async function submit(e) {
    e.preventDefault();setError('')
    const data=new FormData(e.currentTarget)
    try { await api('/api/enquiries',{method:'POST',body:JSON.stringify({name:data.get('name'),email:data.get('email'),phone:data.get('phone'),message:data.get('message')})});setSent(true);e.currentTarget.reset()} catch(err){setError(err.message)}
  }
  return <section id="contact" className="py-16"><div className="container-wide"><div className="card grid overflow-hidden lg:grid-cols-2"><div className="bg-[#12382a] p-8 text-white md:p-12"><div className="text-xs font-black uppercase tracking-[0.18em] text-[#c9f269]">Need guidance?</div><h2 className="mt-3 text-4xl font-black">Let our EV experts help</h2><p className="mt-4 max-w-md text-white/65">Ask about range, charging, ownership costs or the right model for your commute.</p></div><form className="grid gap-4 p-8 md:grid-cols-2" onSubmit={submit}>{sent?<div className="md:col-span-2 rounded-xl bg-green-50 p-5 font-bold text-green-700">Thank you. Your enquiry has been sent.</div>:null}<input className="field" name="name" required placeholder="Full name"/><input className="field" name="email" type="email" required placeholder="Email"/><input className="field md:col-span-2" name="phone" required placeholder="Phone number"/><textarea className="field md:col-span-2" name="message" required rows="4" placeholder="How can we help?"/>{error&&<div className="md:col-span-2"><ErrorBox message={error}/></div>}<button className="btn-primary md:col-span-2" type="submit">Send enquiry <ArrowRight size={18}/></button></form></div></div></section>
}

function ChatWidget() {
  const [open,setOpen]=useState(false)
  const [messages,setMessages]=useState([{role:'assistant',content:'Hi! I am EV Assist. Ask me about range, battery, charging or recommend a bike within your budget.'}])
  const [input,setInput]=useState('')
  const [busy,setBusy]=useState(false)
  const [conversationId,setConversationId]=useState(null)
  async function sendText(text) {
    if(!text.trim() || busy) return
    setInput('')
    setMessages(v=>[...v,{role:'user',content:text}])
    setBusy(true)
    try {
      const response=await api('/api/chat',{method:'POST',body:JSON.stringify({message:text,conversation_id:conversationId})})
      if(response.conversation_id) setConversationId(response.conversation_id)
      setMessages(v=>[...v,{role:'assistant',content:response.reply}])
    } catch(err) {
      setMessages(v=>[...v,{role:'assistant',content:`Sorry, I could not retrieve the showroom information: ${err.message}`}])
    } finally {
      setBusy(false)
    }
  }
  function send(e) {
    e?.preventDefault()
    sendText(input)
  }
  function exportConversationPdf() {
    const pdf = new jsPDF({ unit: 'mm', format: 'a4' })
    const pageWidth = pdf.internal.pageSize.getWidth()
    const pageHeight = pdf.internal.pageSize.getHeight()
    let y = 20

    pdf.setFillColor(18, 56, 42)
    pdf.rect(0, 0, pageWidth, 18, 'F')
    pdf.setTextColor(201, 242, 105)
    pdf.setFont('helvetica', 'bold')
    pdf.setFontSize(16)
    pdf.text('VOLTERRA EV ASSIST', 14, 12)

    pdf.setTextColor(18, 56, 42)
    pdf.setFontSize(13)
    pdf.text('EV Bike Information - Question and Answer Report', 14, y + 8)
    pdf.setFont('helvetica', 'normal')
    pdf.setFontSize(9)
    pdf.setTextColor(100, 110, 104)
    pdf.text(`Generated: ${new Date().toLocaleString()}`, 14, y + 15)
    y += 24

    pdf.setFontSize(10)
    pdf.setTextColor(35, 55, 45)
    messages.forEach((message) => {
      const label = message.role === 'user' ? 'Question' : 'EV Assist'
      const cleanText = message.content.replaceAll('₹', 'Rs. ').replaceAll('•', '-')
      const lines = pdf.splitTextToSize(cleanText, pageWidth - 28)
      const blockHeight = 10 + (lines.length * 5)

      if (y + blockHeight > pageHeight - 16) {
        pdf.addPage()
        y = 16
      }

      pdf.setFont('helvetica', 'bold')
      pdf.setTextColor(message.role === 'user' ? 31 : 31, message.role === 'user' ? 157 : 56, message.role === 'user' ? 99 : 42)
      pdf.text(label, 14, y)
      pdf.setFont('helvetica', 'normal')
      pdf.setTextColor(60, 72, 65)
      pdf.text(lines, 14, y + 6)
      y += blockHeight
    })

    pdf.save(`Volterra-EV-Chat-${new Date().toISOString().slice(0, 10)}.pdf`)
  }
  return <>
    <button onClick={()=>setOpen(!open)} className="fixed bottom-6 right-6 z-50 grid h-14 w-14 place-items-center rounded-full bg-[#12382a] text-[#c9f269] shadow-2xl" aria-label="Open EV assistant">{open?<X/>:<MessageCircle/>}</button>
    {open&&<div className="fixed bottom-24 right-6 z-50 flex h-[520px] w-[min(380px,calc(100%-48px))] flex-col overflow-hidden rounded-[24px] border border-[#e5ebe6] bg-white shadow-2xl"><div className="flex items-center gap-3 bg-[#12382a] p-5 text-white"><div className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#c9f269] text-[#12382a]"><Sparkles size={19}/></div><div className="min-w-0 flex-1"><b>EV Assist</b><div className="text-xs text-white/60">Showroom AI</div></div><button type="button" onClick={exportConversationPdf} disabled={messages.length < 2} className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-white/20 text-white disabled:cursor-not-allowed disabled:opacity-40" title="Download question and answer PDF" aria-label="Download question and answer PDF"><Download size={17}/></button></div><div className="flex gap-2 overflow-x-auto border-b border-[#edf0ec] px-3 py-2">{['OLA bikes','Ather 450X','Compare models','Bike under 1.5 lakh'].map(prompt=><button key={prompt} type="button" disabled={busy} onClick={()=>sendText(prompt)} className="shrink-0 rounded-full border border-[#dce7df] bg-[#f7faf7] px-3 py-1.5 text-xs font-bold text-[#4d6758]">{prompt}</button>)}</div><div className="chat-scroll flex-1 space-y-3 overflow-y-auto bg-[#f7f9f6] p-4">{messages.map((m,i)=><div key={i} className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-6 ${m.role==='user'?'ml-auto bg-[#1f9d63] text-white':'bg-white text-[#53635a] shadow-sm'}`}>{m.content}</div>)}{busy&&<div className="rounded-2xl bg-white px-4 py-3 text-sm text-[#68786f]">Thinking...</div>}</div><form className="flex gap-2 border-t border-[#edf0ec] p-3" onSubmit={send}><input className="field" value={input} onChange={e=>setInput(e.target.value)} placeholder="Ask EV Assist..."/><button className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[#1f9d63] text-white" type="submit"><ArrowRight size={18}/></button></form></div>}
  </>
}

function CustomerDashboard({ auth, logout }) {
  const navigate=useNavigate()
  const [data,setData]=useState(null)
  const [bikes,setBikes]=useState([])
  const [error,setError]=useState('')

  useEffect(()=>{
    if(!auth){navigate('/login');return}
    if(auth.role==='admin'){navigate('/admin');return}
    Promise.all([api('/api/customer/dashboard'), api('/api/bikes')])
      .then(([customerData,bikeData])=>{
        setData(customerData)
        setBikes(bikeData)
      })
      .catch(e=>setError(e.message))
  },[auth,navigate])

  const bikeById=id=>bikes.find(bike=>bike.id===id)

  return (
    <main className="min-h-[calc(100vh-80px)] bg-[#f7f9f6]">
      <div className="container-wide py-8 md:py-10">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="text-xs font-black uppercase tracking-[0.18em] text-[#1f9d63]">My showroom</div>
            <h1 className="mt-2 text-3xl font-black text-[#12382a] md:text-4xl">Welcome, {data?.profile.name || auth?.name}</h1>
          </div>
          <button className="btn-outline" onClick={logout}><LogOut size={17}/> Sign out</button>
        </div>
        {error&&<div className="mt-6"><ErrorBox message={error}/></div>}

        <div className="mt-7 grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-[#e7ede8] bg-white p-5"><CalendarDays className="text-[#1f9d63]"/><b className="mt-4 block text-3xl text-[#12382a]">{data?.counts.test_rides||0}</b><div className="mt-1 text-sm text-[#718078]">Test ride requests</div></div>
          <div className="rounded-2xl border border-[#e7ede8] bg-white p-5"><MessageCircle className="text-[#1f9d63]"/><b className="mt-4 block text-3xl text-[#12382a]">{data?.counts.enquiries||0}</b><div className="mt-1 text-sm text-[#718078]">Customer enquiries</div></div>
          <div className="rounded-2xl border border-[#e7ede8] bg-white p-5"><ShoppingBag className="text-[#1f9d63]"/><b className="mt-4 block text-3xl text-[#12382a]">{JSON.parse(localStorage.getItem('ev_compare')||'[]').length}</b><div className="mt-1 text-sm text-[#718078]">Bikes to compare</div></div>
        </div>

        <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_360px]">
          <div className="rounded-2xl border border-[#e7ede8] bg-white p-6">
            <div className="flex items-center justify-between"><div><b className="text-lg text-[#12382a]">My test rides</b><p className="mt-1 text-sm text-[#718078]">Upcoming and recent bookings</p></div><Link className="text-sm font-black text-[#1f9d63]" to="/test-ride">Book a ride</Link></div>
            <div className="mt-5 divide-y divide-[#edf0ec]">
              {(data?.test_rides||[]).map(ride=>{
                const bike=bikeById(ride.bike_id)
                return <div className="grid gap-3 py-4 sm:grid-cols-[1fr_auto]"><div><b className="text-sm text-[#173528]">{bike ? `${bike.brand.name} ${bike.name}` : 'EV test ride'}</b><div className="mt-1 text-xs text-[#718078]">{ride.showroom_location}</div></div><div className="text-right"><div className="text-sm font-bold text-[#173528]">{new Date(ride.preferred_date).toLocaleString()}</div><span className="mt-2 inline-block rounded-full bg-[#edf7ef] px-3 py-1 text-xs font-bold text-[#1f9d63]">{ride.status}</span></div></div>
              })}
              {(data?.test_rides||[]).length===0&&<div className="py-10 text-center text-sm text-[#718078]">You have not booked a test ride yet.</div>}
            </div>
          </div>

          <div className="rounded-2xl bg-[#12382a] p-6 text-white">
            <UserRound className="text-[#c9f269]"/>
            <b className="mt-4 block text-xl">Account details</b>
            <div className="mt-5 space-y-3 text-sm"><div><div className="text-xs text-white/50">Name</div><b>{data?.profile.name||auth?.name}</b></div><div><div className="text-xs text-white/50">Email</div><b className="break-all">{data?.profile.email||''}</b></div></div>
            <Link className="mt-6 flex items-center justify-between rounded-xl bg-white/10 px-4 py-3 text-sm font-bold" to="/bikes"><span>Explore EV bikes</span><ArrowRight size={17}/></Link>
          </div>
        </div>

        <div className="mt-6 rounded-2xl border border-[#e7ede8] bg-white p-6">
          <b className="text-lg text-[#12382a]">My enquiries</b>
          <div className="mt-4 divide-y divide-[#edf0ec]">
            {(data?.enquiries||[]).map(item=><div className="flex items-start justify-between gap-4 py-4"><div><b className="text-sm text-[#173528]">Showroom enquiry</b><p className="mt-1 text-sm text-[#718078]">{item.message}</p></div><span className="shrink-0 rounded-full bg-[#f2f5f2] px-3 py-1 text-xs font-bold text-[#718078]">{item.status}</span></div>)}
            {(data?.enquiries||[]).length===0&&<div className="py-8 text-center text-sm text-[#718078]">No enquiries submitted yet.</div>}
          </div>
        </div>
      </div>
    </main>
  )
}

function Admin({ auth, logout }) {
  const navigate=useNavigate()
  const [stats,setStats]=useState(null)
  const [popularity,setPopularity]=useState([])
  const [bikes,setBikes]=useState([])
  const [enquiries,setEnquiries]=useState([])
  const [testRides,setTestRides]=useState([])
  const [employees,setEmployees]=useState([])
  const [showrooms,setShowrooms]=useState([])
  const [showroomPerformance,setShowroomPerformance]=useState([])
  const [customers,setCustomers]=useState([])
  const [visitors,setVisitors]=useState([])
  const [error,setError]=useState('')
  const [saleMessage,setSaleMessage]=useState('')
  useEffect(()=>{
    if(auth?.role!=='admin'){navigate('/login');return}
    Promise.all([
      api('/api/dashboard/stats'),
      api('/api/dashboard/bike-popularity'),
      api('/api/bikes'),
      api('/api/enquiries'),
      api('/api/test-rides'),
      api('/api/dashboard/employees'),
      api('/api/showrooms'),
      api('/api/dashboard/showroom-performance'),
      api('/api/dashboard/customers'),
      api('/api/dashboard/visitors'),
    ])
      .then(([statsData, popularityData, bikeData, enquiryData, rideData, employeeData, showroomData, showroomDataPerformance, customerData, visitorData]) => {
        setStats(statsData)
        setPopularity(popularityData)
        setBikes(bikeData)
        setEnquiries(enquiryData)
        setTestRides(rideData)
        setEmployees(employeeData)
        setShowrooms(showroomData)
        setShowroomPerformance(showroomDataPerformance)
        setCustomers(customerData)
        setVisitors(visitorData)
      })
      .catch(e=>setError(e.message))
  },[auth,navigate])

  async function downloadPowerBiCsv() {
    const token = localStorage.getItem('ev_token')
    const response = await fetch(`${API}/api/dashboard/powerbi-export`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    })
    if (!response.ok) throw new Error('Could not export Power BI data')
    const blob = await response.blob()
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'ev-showroom-powerbi.csv'
    link.click()
    URL.revokeObjectURL(url)
  }

  async function recordSale(e) {
    e.preventDefault()
    setSaleMessage('')
    const form=e.currentTarget
    const data=new FormData(form)
    try {
      await api('/api/dashboard/sales',{
        method:'POST',
        body:JSON.stringify({
          bike_id:Number(data.get('bike')),
          quantity:Number(data.get('quantity')),
          sale_price:Number(data.get('price')),
          showroom_id:data.get('showroom') ? Number(data.get('showroom')) : null,
          employee_id:data.get('employee') ? Number(data.get('employee')) : null,
        }),
      })
      setSaleMessage('Sale recorded successfully')
      form.reset()
      const popularityData=await api('/api/dashboard/bike-popularity')
      setPopularity(popularityData)
    } catch(err) {
      setSaleMessage(err.message)
    }
  }

  const topPopular=popularity.slice(0,3)

  return (
    <main className="admin-page min-h-[calc(100vh-80px)] bg-[#090b0a]">
      <div className="mx-auto grid max-w-[1440px] grid-cols-[180px_1fr] xl:grid-cols-[220px_1fr]">
        <aside className="min-h-[calc(100vh-80px)] border-r border-white/10 bg-[#12382a] px-4 py-7 text-white">
          <div className="flex items-center gap-3"><div className="grid h-10 w-10 place-items-center rounded-xl bg-[#c9f269] text-[#12382a]"><Zap size={20}/></div><div><b>VOLTERRA</b><div className="text-xs text-white/50">Admin Console</div></div></div>
          <nav className="mt-10 space-y-2 text-sm font-bold">
            <button className="flex w-full items-center gap-3 rounded-xl bg-[#c9f269] px-4 py-3 text-left text-[#12382a]"><LayoutDashboard size={18}/> Overview</button>
            <Link to="/bikes" className="flex items-center gap-3 rounded-xl border border-white/15 bg-white/10 px-4 py-3 text-white hover:bg-white/15"><Car size={18}/> Inventory</Link>
            <Link to="/test-ride" className="flex items-center gap-3 rounded-xl border border-white/15 bg-white/10 px-4 py-3 text-white hover:bg-white/15"><CalendarDays size={18}/> Test rides</Link>
          </nav>
          <button onClick={logout} className="mt-10 flex items-center gap-3 px-4 py-3 text-sm font-bold text-white/65"><LogOut size={18}/> Sign out</button>
        </aside>

        <div className="px-4 py-6 md:px-8 md:py-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div><div className="text-xs font-black uppercase tracking-[0.18em] text-[#1f9d63]">Admin workspace</div><h1 className="mt-2 text-3xl font-black text-[#12382a] md:text-4xl">Showroom overview</h1><p className="mt-2 text-sm text-[#718078]">Live customer interest and recorded sales</p></div>
            <button className="btn-dark" onClick={downloadPowerBiCsv}><Download size={17}/> Export Power BI</button>
          </div>
          {error&&<div className="mt-6"><ErrorBox message={error}/></div>}

          <div className="mt-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {[['Inventory',stats?.bikes||0,Car],['EV brands',stats?.brands||0,Trophy],['Enquiries',stats?.enquiries||0,MessageCircle],['Test rides',stats?.test_rides||0,CalendarDays]].map(([label,value,Icon])=>{const I=Icon;return (
              <div className="rounded-2xl border border-white bg-white p-5 shadow-[0_12px_35px_rgba(18,56,42,.06)]" key={label}>
                <div className="flex items-center justify-between"><span className="text-sm font-bold text-[#718078]">{label}</span><div className="grid h-10 w-10 place-items-center rounded-xl bg-[#edf7ef] text-[#1f9d63]"><I size={18}/></div></div>
                <b className="mt-5 block text-3xl text-[#12382a]">{value}</b>
                <div className="mt-2 text-xs text-[#91a098]">Current showroom data</div>
              </div>
            )})}
          </div>

          <div className="mt-6 grid gap-6 xl:grid-cols-[1fr_340px]">
            <div className="rounded-2xl border border-white bg-white p-6 shadow-[0_12px_35px_rgba(18,56,42,.06)]">
              <div className="flex items-start justify-between"><div><b className="text-lg text-[#12382a]">Customer interest</b><p className="mt-1 text-sm text-[#718078]">Enquiries and test ride requests</p></div><span className="rounded-full bg-[#edf7ef] px-3 py-1 text-xs font-black text-[#1f9d63]">Live</span></div>
              <div className="mt-6 h-72"><ResponsiveContainer width="100%" height="100%"><BarChart data={popularity} barSize={34}><CartesianGrid stroke="#34372f" strokeDasharray="3 3" vertical={false}/><XAxis dataKey="bike" tick={{fontSize:11, fill:'#aaa99f'}}/><YAxis allowDecimals={false} tick={{fill:'#aaa99f'}}/><Tooltip contentStyle={{background:'#111411',border:'1px solid rgba(212,175,55,.25)',borderRadius:'12px',color:'#f5f1e8'}}/><Bar dataKey="interest_score" name="Interest" fill="#d4af37" radius={[8,8,0,0]}/></BarChart></ResponsiveContainer></div>
            </div>

            <div className="rounded-2xl bg-[#12382a] p-6 text-white shadow-[0_12px_35px_rgba(18,56,42,.16)]">
              <b className="text-lg">Record sale</b><p className="mt-1 text-sm text-white/55">Enter verified showroom sales</p>
              <form className="mt-6 space-y-3" onSubmit={recordSale}>
                <select className="field text-[#173528]" name="bike" required><option value="">Select bike</option>{bikes.map(bike=><option key={bike.id} value={bike.id}>{bike.brand.name} {bike.name}</option>)}</select>
                <select className="field text-[#173528]" name="showroom"><option value="">Select showroom</option>{showrooms.map(showroom=><option key={showroom.id} value={showroom.id}>{showroom.city} - {showroom.name}</option>)}</select>
                <select className="field text-[#173528]" name="employee"><option value="">Select employee</option>{employees.map(employee=><option key={employee.id} value={employee.id}>{employee.name} - {employee.role}</option>)}</select>
                <input className="field" name="quantity" type="number" min="1" defaultValue="1" required placeholder="Quantity"/>
                <input className="field" name="price" type="number" min="1" required placeholder="Sale amount"/>
                <button className="btn-primary w-full" type="submit">Save sale</button>
                {saleMessage&&<div className="rounded-xl bg-white/10 px-3 py-2 text-xs text-white/80">{saleMessage}</div>}
              </form>
            </div>
          </div>

          <div className="mt-6 grid gap-6 xl:grid-cols-[1fr_360px]">
            <div className="overflow-hidden rounded-2xl border border-white bg-white shadow-[0_12px_35px_rgba(18,56,42,.06)]">
              <div className="flex items-center justify-between border-b border-[#edf0ec] px-6 py-5">
                <div><b className="text-[#12382a]">Customer visits</b><p className="mt-1 text-xs text-[#718078]">Test ride date, time and showroom</p></div>
                <span className="rounded-full bg-[#edf7ef] px-3 py-1 text-xs font-black text-[#1f9d63]">{visitors.length}</span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[760px] text-left">
                  <thead className="bg-[#f7f9f6] text-[11px] uppercase tracking-[0.08em] text-[#718078]">
                    <tr><th className="px-6 py-3">Customer</th><th className="px-4 py-3">Date & time</th><th className="px-4 py-3">Showroom</th><th className="px-4 py-3">Purchase purpose</th><th className="px-4 py-3">Contact</th><th className="px-6 py-3">Status</th></tr>
                  </thead>
                  <tbody className="divide-y divide-[#edf0ec]">
                    {visitors.slice(0,8).map(visitor=>{
                      const bike=bikes.find(item=>item.id===visitor.bike_id)
                      return <tr key={visitor.id}>
                        <td className="px-6 py-4"><b className="block text-sm text-[#173528]">{visitor.name}</b><span className="text-xs text-[#718078]">{bike ? `${bike.brand.name} ${bike.name}` : 'EV test ride'}</span></td>
                        <td className="px-4 py-4 text-sm font-bold text-[#173528]">{new Date(visitor.preferred_date).toLocaleString()}</td>
                        <td className="px-4 py-4 text-xs text-[#718078]">{visitor.showroom}</td>
                        <td className="px-4 py-4 text-xs text-[#718078]">{visitor.purchase_purpose || 'Not provided'}</td>
                        <td className="px-4 py-4 text-xs text-[#718078]"><div>{visitor.email}</div><div>{visitor.phone}</div></td>
                        <td className="px-6 py-4"><span className="rounded-full bg-[#edf7ef] px-3 py-1 text-xs font-bold text-[#1f9d63]">{visitor.status}</span></td>
                      </tr>
                    })}
                  </tbody>
                </table>
              </div>
              {visitors.length===0&&<div className="px-6 py-8 text-center text-sm text-[#718078]">No test ride customers yet</div>}
            </div>

            <div className="rounded-2xl border border-white bg-white p-6 shadow-[0_12px_35px_rgba(18,56,42,.06)]">
              <b className="text-[#12382a]">Registered customers</b>
              <div className="mt-5 space-y-4">{customers.slice(0,6).map(customer=><div key={customer.id} className="rounded-xl border border-[#edf0ec] p-4"><b className="block text-sm text-[#173528]">{customer.name}</b><div className="mt-1 truncate text-xs text-[#718078]">{customer.email}</div><div className="mt-3 flex gap-2 text-[10px] font-bold"><span className="rounded-full bg-[#edf7ef] px-2 py-1 text-[#1f9d63]">{customer.test_rides} rides</span><span className="rounded-full bg-[#f2f5f2] px-2 py-1 text-[#718078]">{customer.completed_visits} visits</span></div></div>)}</div>
              {customers.length===0&&<div className="py-8 text-center text-sm text-[#718078]">No registered customers yet</div>}
            </div>
          </div>

          <div className="mt-6 grid gap-6 xl:grid-cols-[1fr_360px]">
            <div className="overflow-hidden rounded-2xl border border-white bg-white shadow-[0_12px_35px_rgba(18,56,42,.06)]">
              <div className="flex items-center justify-between border-b border-[#edf0ec] px-6 py-5"><div><b className="text-[#12382a]">Recent enquiries</b><p className="mt-1 text-xs text-[#718078]">Latest customer messages</p></div><span className="rounded-full bg-[#edf7ef] px-3 py-1 text-xs font-black text-[#1f9d63]">{enquiries.length}</span></div>
              <div className="divide-y divide-[#edf0ec]">{enquiries.slice(0,5).map(item=><div className="grid gap-2 px-6 py-4 sm:grid-cols-[1fr_180px]"><div><b className="text-sm text-[#173528]">{item.name}</b><div className="mt-1 text-xs text-[#718078]">{item.message}</div></div><div className="text-right"><div className="text-xs text-[#718078]">{item.email}</div><span className="mt-2 inline-block rounded-full bg-[#f2f5f2] px-2 py-1 text-[10px] font-black text-[#718078]">{item.status}</span></div></div>)}</div>
              {enquiries.length===0&&<div className="px-6 py-8 text-center text-sm text-[#718078]">No enquiries yet</div>}
            </div>

            <div className="rounded-2xl border border-white bg-white p-6 shadow-[0_12px_35px_rgba(18,56,42,.06)]">
              <b className="text-[#12382a]">Most interested bikes</b>
              <div className="mt-5 space-y-4">{topPopular.map((item,index)=><div key={item.bike_id} className="flex items-center gap-3"><div className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#edf7ef] text-sm font-black text-[#1f9d63]">{index+1}</div><div className="min-w-0 flex-1"><b className="block truncate text-sm text-[#173528]">{item.brand} {item.bike}</b><div className="mt-1 h-1.5 rounded-full bg-[#edf0ec]"><div className="h-full rounded-full bg-[#1f9d63]" style={{width:`${item.interest_score ? Math.max(12, item.interest_score*20) : 4}%`}}/></div></div><span className="text-xs font-black text-[#718078]">{item.interest_score}</span></div>)}</div>
            </div>
          </div>
        </div>
      </div>
    </main>
  )
}

function App() {
  const authContext=useAuth()
  return (
    <BrowserRouter>
      <div className="page-shell"><Header auth={authContext.auth} logout={authContext.logout}/>
        <Routes>
          <Route path="/" element={<><HomePage/><Enquiry/></>}/>
          <Route path="/bikes" element={<BikeList/>}/>
          <Route path="/bikes/:id" element={<BikeDetail/>}/>
          <Route path="/compare" element={<ComparePage/>}/>
          <Route path="/test-ride" element={<TestRidePage/>}/>
          <Route path="/login" element={<LoginPage authContext={authContext}/>}/>
          <Route path="/dashboard" element={<CustomerDashboard auth={authContext.auth} logout={authContext.logout}/>}/>
          <Route path="/admin" element={<Admin auth={authContext.auth} logout={authContext.logout}/>}/>
        </Routes>
        <Footer/><ChatWidget/>
      </div>
    </BrowserRouter>
  )
}

export default App
