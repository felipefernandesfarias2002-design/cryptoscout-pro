import React, { useEffect, useMemo, useState } from 'react'
import { LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid, ResponsiveContainer, Brush } from 'recharts'
import { BarChart3, ScanSearch, ShieldHalf, History, Settings, Loader2, Star, StarOff } from 'lucide-react'
import { useSettings } from '../store/useSettings'
import { fetchSeries, fetchMarketsTop, askLLM } from '../lib/api'
import { planTrade, rsi, macd } from '../lib/indicators'

type Tab = 'dashboard'|'screener'|'risk'|'backtest'|'settings'

export default function App(){
  const [tab, setTab] = useState<Tab>('dashboard')
  return (
    <div className="min-h-screen p-4">
      <div className="max-w-6xl mx-auto">
        <header className="flex items-center justify-between mb-4">
          <h1 className="text-xl font-semibold">CryptoScout Pro</h1>
          <nav className="flex gap-2 text-sm">
            <TabBtn icon={<BarChart3 size={16}/>} active={tab==='dashboard'} onClick={()=>setTab('dashboard')}>Dashboard</TabBtn>
            <TabBtn icon={<ScanSearch size={16}/>} active={tab==='screener'} onClick={()=>setTab('screener')}>Screener</TabBtn>
            <TabBtn icon={<ShieldHalf size={16}/>} active={tab==='risk'} onClick={()=>setTab('risk')}>Risco</TabBtn>
            <TabBtn icon={<History size={16}/>} active={tab==='backtest'} onClick={()=>setTab('backtest')}>Backtest</TabBtn>
            <TabBtn icon={<Settings size={16}/>} active={tab==='settings'} onClick={()=>setTab('settings')}>Config</TabBtn>
          </nav>
        </header>
        {tab==='dashboard' && <Dashboard/>}
        {tab==='screener' && <Screener/>}
        {tab==='risk' && <RiskPage/>}
        {tab==='backtest' && <Backtest/>}
        {tab==='settings' && <SettingsPage/>}
        <footer className="text-xs text-slate-400 mt-8">Este app é educacional. Não é recomendação de investimento.</footer>
      </div>
    </div>
  )
}

function TabBtn({children, active, onClick, icon}:{children:React.ReactNode, active:boolean, onClick:()=>void, icon:React.ReactNode}){
  return <button onClick={onClick} className={`px-3 py-1 rounded ${active?'bg-sky-600':'bg-slate-800 hover:bg-slate-700'}`}>
    <span className="inline-flex items-center gap-1">{icon}{children}</span>
  </button>
}

function Dashboard(){
  const { asset, days, vs, set } = useSettings()
  const [series, setSeries] = useState<{t:number; price:number}[]>([])
  const [loading, setLoading] = useState(false)
  const [plan, setPlan] = useState<any>({ canEnter:false, entry:null, stop:null, partials:[] })
  const [ai, setAI] = useState<string>('')

  async function load(){
    setLoading(true)
    try{
      const s = await fetchSeries(asset, vs, days)
      setSeries(s)
      const p = planTrade(s)
      setPlan(p)
      const summary = p.canEnter ? `Entrada ${p.entry?.toFixed(4)} | Stop ${p.stop?.toFixed(4)} | TPs ${p.partials.map((x:number)=>x.toFixed(4)).join(', ')}` : 'Sem entrada clara — aguarde padrão.'
      setAI(summary)
    }catch(e:any){ setAI(e?.message || 'Falha ao carregar') }
    finally{ setLoading(false) }
  }

  useEffect(()=>{ load() }, [])

  const data = useMemo(()=> series.map(s=>({ label: new Date(s.t).toLocaleString(), price: s.price })), [series])

  return (
    <div className="space-y-4">
      <div className="bg-panel rounded p-3">
        <div className="flex flex-wrap gap-2 items-center">
          <input className="bg-slate-900 rounded px-2 py-1" value={asset} onChange={e=>set({asset:e.target.value})} placeholder="ex: solana"/>
          <select className="bg-slate-900 rounded px-2 py-1" value={days} onChange={e=>set({days: e.target.value as any})}>
            <option value="1">1d</option><option value="7">7d</option><option value="30">30d</option><option value="90">90d</option>
          </select>
          <button onClick={load} className="px-3 py-1 rounded bg-sky-600 inline-flex items-center gap-2">
            {loading?<Loader2 className="animate-spin" size={16}/>:'Buscar'}
          </button>
        </div>
        <div className="mt-2 text-sm text-slate-300">{ai}</div>
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        <div className="bg-panel rounded p-3 h-[360px]">
          <div className="text-sm text-slate-400 mb-1">Preço</div>
          <ResponsiveContainer>
            <LineChart data={data}>
              <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
              <XAxis dataKey="label" hide /><YAxis domain={['auto','auto']}/><Tooltip/>
              <Line type="monotone" dataKey="price" strokeWidth={2} dot={false}/>
              <Brush height={20} travellerWidth={8} />
            </LineChart>
          </ResponsiveContainer>
        </div>
        <div className="bg-panel rounded p-3 h-[360px]">
          <div className="text-sm text-slate-400 mb-1">RSI / MACD</div>
          <IndicatorPanel series={series}/>
        </div>
      </div>

      <PlanCard plan={plan}/>
    </div>
  )
}

function IndicatorPanel({series}:{series:{t:number; price:number}[]}){
  const prices = series.map(s=>s.price)
  const r = rsi(prices,14)
  const { macdLine, signalLine } = macd(prices,12,26,9)
  const d = series.map((s,i)=>({ label: new Date(s.t).toLocaleString(), rsi: r[i], macd: macdLine[i], signal: signalLine[i] }))
  return (
    <ResponsiveContainer>
      <LineChart data={d}>
        <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
        <XAxis dataKey="label" hide />
        <YAxis yAxisId="left" domain={[0,100]} />
        <YAxis yAxisId="right" orientation="right" />
        <Tooltip />
        <Line yAxisId="left" type="monotone" dataKey="rsi" dot={false} strokeWidth={2} />
        <Line yAxisId="right" type="monotone" dataKey="macd" dot={false} />
        <Line yAxisId="right" type="monotone" dataKey="signal" dot={false} strokeDasharray="4 2" />
      </LineChart>
    </ResponsiveContainer>
  )
}

function PlanCard({plan}:{plan:any}){
  return (
    <div className="bg-panel rounded p-3">
      <div className="text-sm text-slate-300 mb-2">Plano de Trade</div>
      {plan.canEnter ? (
        <div>
          <div className="text-emerald-400">✔ Entrada favorável</div>
          <div>Entrada: {plan.entry?.toFixed(4)}</div>
          <div>Stop: {plan.stop?.toFixed(4)} {plan.entry && plan.stop ? <span className="text-slate-400">({((plan.entry - plan.stop)/plan.entry*100).toFixed(2)}%)</span> : null}</div>
          <ul className="list-disc pl-5">
            {plan.partials.map((p:number,i:number)=>(<li key={i}>TP{i+1}: {p.toFixed(4)}</li>))}
          </ul>
          <div className="text-xs text-slate-400 mt-2">Sugestão: 30% / 40% / 30% nas parciais.</div>
        </div>
      ) : <div className="text-rose-400">✘ Sem entrada no momento</div>}
    </div>
  )
}

function Screener(){
  const { vs, watchlist, toggleWatch } = useSettings()
  const [rows, setRows] = useState<any[]>([])
  const [loading, setLoading] = useState(false)

  async function load(){
    setLoading(true)
    try{
      const mkts = await fetchMarketsTop(vs, 50) // inclui sparkline 7d
      // calcula sinal por sparkline
      const out = mkts.map(m=>{
        const prices = (m.sparkline_in_7d?.price || []).slice(-168) // 7d hourly aprox
        const series = prices.map((p:number,i:number)=>({ t:i, price:p }))
        const plan = planTrade(series)
        return {
          id: m.id,
          symbol: m.symbol.toUpperCase(),
          name: m.name,
          price: m.current_price,
          change24h: m.price_change_percentage_24h,
          mcap: m.market_cap,
          canEnter: plan.canEnter,
          entry: plan.entry,
          stop: plan.stop,
          partials: plan.partials
        }
      }).sort((a,b)=> (b.canEnter - a.canEnter) || (b.change24h - a.change24h))
      setRows(out)
    }catch(e:any){ console.error(e) }
    finally{ setLoading(false) }
  }
  useEffect(()=>{ load() }, [])

  return (
    <div className="bg-panel rounded p-3">
      <div className="flex items-center justify-between mb-2">
        <div className="text-sm text-slate-300">Top 50 por market cap (sinal BRK/PB20/MACD+)</div>
        <button onClick={load} className="px-3 py-1 rounded bg-slate-800">{loading? 'Atualizando…':'Recarregar'}</button>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="text-slate-400">
            <tr><th className="text-left p-2">#</th><th className="text-left p-2">Ativo</th><th className="text-right p-2">Preço</th><th className="text-right p-2">24h</th><th className="text-right p-2">Sinal</th><th className="text-right p-2">Ações</th></tr>
          </thead>
          <tbody>
            {rows.map((r,i)=>(
              <tr key={r.id} className="border-t border-slate-800">
                <td className="p-2">{i+1}</td>
                <td className="p-2">{r.name} <span className="text-slate-400">({r.symbol})</span></td>
                <td className="p-2 text-right">${r.price?.toLocaleString()}</td>
                <td className={`p-2 text-right ${r.change24h>=0?'text-emerald-400':'text-rose-400'}`}>{(r.change24h||0).toFixed(2)}%</td>
                <td className="p-2 text-right">{r.canEnter ? '✔ Possível entrada' : '-'}</td>
                <td className="p-2 text-right">
                  <button onClick={()=>toggleWatch(r.id)} className="px-2 py-1 rounded bg-slate-800 inline-flex items-center gap-1">
                    {watchlist.includes(r.id)? <><Star size={14}/> Remover</> : <><StarOff size={14}/> Observar</>}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function RiskPage(){
  const [balance, setBalance] = useState(1000)
  const [riskPct, setRiskPct] = useState(1)
  const [entry, setEntry] = useState<number|null>(null)
  const [stop, setStop] = useState<number|null>(null)

  const maxLoss = useMemo(()=> balance * (riskPct/100), [balance, riskPct])
  const size = useMemo(()=> {
    if (!entry || !stop || entry<=stop) return 0
    const riskPerUnit = entry - stop
    return Math.floor(maxLoss / riskPerUnit)
  }, [entry, stop, maxLoss])

  return (
    <div className="bg-panel rounded p-3 space-y-3">
      <div className="text-sm text-slate-300">Gerenciamento de Risco</div>
      <div className="grid md:grid-cols-2 gap-3">
        <div className="space-y-2">
          <label className="block text-xs">Balanço (USD)</label>
          <input className="w-full bg-slate-900 rounded px-2 py-1" type="number" value={balance} onChange={e=>setBalance(parseFloat(e.target.value)||0)} />
          <label className="block text-xs">Risco por trade (%)</label>
          <input className="w-full bg-slate-900 rounded px-2 py-1" type="number" value={riskPct} onChange={e=>setRiskPct(parseFloat(e.target.value)||0)} />
          <label className="block text-xs">Entrada</label>
          <input className="w-full bg-slate-900 rounded px-2 py-1" type="number" value={entry??''} onChange={e=>setEntry(parseFloat(e.target.value)||null)} />
          <label className="block text-xs">Stop</label>
          <input className="w-full bg-slate-900 rounded px-2 py-1" type="number" value={stop??''} onChange={e=>setStop(parseFloat(e.target.value)||null)} />
        </div>
        <div className="space-y-2 text-sm">
          <div>Perda máxima planejada: <strong>${maxLoss.toFixed(2)}</strong></div>
          <div>Tamanho da posição: <strong>{size}</strong> unidades</div>
          <div className="text-slate-400">Dica: mantenha o risco por trade entre 0.5% e 1.5%.</div>
        </div>
      </div>
    </div>
  )
}

function Backtest(){
  const { asset, vs } = useSettings()
  const [series, setSeries] = useState<{t:number; price:number}[]>([])
  const [days, setDays] = useState<'7'|'30'|'90'>('30')
  const [res, setRes] = useState<any>(null)
  const [loading, setLoading] = useState(false)

  async function load(){
    setLoading(true)
    try{
      const s = await fetchSeries(asset, vs, days)
      setSeries(s)
      // estratégia: gerar sinal quando planTrade diz "canEnter" e sair em TP2 ou stop
      let wins=0, losses=0, rSum=0, trades=0
      let i=30
      while (i < s.length){
        const window = s.slice(0, i+1)
        const p = planTrade(window)
        if (p.canEnter){
          trades++
          const entry = p.entry!
          const stop = p.stop!
          const tp2 = p.partials[1]
          let outcome = 0 // R
          for (let j=i+1;j<s.length;j++){
            const price = s[j].price
            if (price >= tp2){ outcome = 1.8; i=j; break }
            if (price <= stop){ outcome = -1; i=j; break }
            if (j===s.length-1){ outcome = (price-entry)/(entry-stop); i=j }
          }
          if (outcome>0) wins++; else losses++
          rSum += outcome
        }
        i++
      }
      setRes({ trades, wins, losses, avgR: trades? rSum/trades : 0, totalR: rSum })
    }catch(e){ console.error(e) }
    finally{ setLoading(false) }
  }
  useEffect(()=>{ load() }, [days, asset])

  return (
    <div className="space-y-3">
      <div className="bg-panel rounded p-3 flex items-center gap-2">
        <div className="text-sm text-slate-300 flex-1">Backtest simples — sai em TP2 (+1.8R) ou stop (-1R)</div>
        <select className="bg-slate-900 rounded px-2 py-1" value={days} onChange={e=>setDays(e.target.value as any)}>
          <option value="7">7d</option><option value="30">30d</option><option value="90">90d</option>
        </select>
        <button onClick={load} className="px-3 py-1 rounded bg-slate-800">{loading?'Rodando…':'Recalcular'}</button>
      </div>
      {res && (
        <div className="bg-panel rounded p-3 text-sm grid md:grid-cols-4 gap-3">
          <div>Trades: <strong>{res.trades}</strong></div>
          <div>Win/Loss: <strong>{res.wins}/{res.losses}</strong></div>
          <div>Média R: <strong>{res.avgR.toFixed(2)}</strong></div>
          <div>Total R: <strong>{res.totalR.toFixed(2)}</strong></div>
        </div>
      )}
    </div>
  )
}

function SettingsPage(){
  const s = useSettings()
  const [url, setUrl] = useState<string>(s.llmUrl || '/api/llm')
  const [key, setKey] = useState<string>('')
  return (
    <div className="bg-panel rounded p-3 space-y-2">
      <div className="text-sm text-slate-300">Configurações</div>
      <div className="grid md:grid-cols-2 gap-3">
        <div>
          <label className="block text-xs">Endpoint IA (proxy)</label>
          <input className="w-full bg-slate-900 rounded px-2 py-1" value={url} onChange={e=>setUrl(e.target.value)} placeholder="/api/llm"/>
        </div>
        <div>
          <label className="block text-xs">API Key (dev local)</label>
          <input className="w-full bg-slate-900 rounded px-2 py-1" type="password" value={key} onChange={e=>setKey(e.target.value)} placeholder="apenas para dev local"/>
        </div>
      </div>
      <div className="text-xs text-slate-400">Em produção, NÃO exponha a chave no client. Configure as envs no provedor (Vercel/Netlify) e use o proxy /api/llm.</div>
    </div>
  )
}
