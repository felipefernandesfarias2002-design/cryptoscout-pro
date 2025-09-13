export function ema(values: number[], period: number){
  const k = 2/(period+1)
  let prev: number | null = null
  return values.map((v,i)=>{
    if (i===0){ prev=v; return v }
    const next = (v - (prev as number)) * k + (prev as number)
    prev = next; return next
  })
}
export function rsi(values: number[], period=14){
  if (values.length<2) return new Array(values.length).fill(null)
  const gains=[0], losses=[0]
  for (let i=1;i<values.length;i++){
    const d = values[i]-values[i-1]
    gains.push(Math.max(0,d)); losses.push(Math.max(0,-d))
  }
  let ag = gains.slice(1,period+1).reduce((a,b)=>a+b,0)/period
  let al = losses.slice(1,period+1).reduce((a,b)=>a+b,0)/period
  const out:(number|null)[] = new Array(values.length).fill(null)
  for (let i=period+1;i<values.length;i++){
    ag = (ag*(period-1)+gains[i])/period
    al = (al*(period-1)+losses[i])/period
    const rs = al===0? 100: ag/al
    out[i] = 100 - 100/(1+rs)
  }
  return out
}
export function macd(values: number[], fast=12, slow=26, signal=9){
  const ef = ema(values, fast), es = ema(values, slow)
  const macdLine = ef.map((v,i)=> v - es[i])
  const signalLine = ema(macdLine, signal)
  const histogram = macdLine.map((v,i)=> v - signalLine[i])
  return { macdLine, signalLine, histogram }
}
export function localSR(data: {price:number}[]){
  const supports:number[] = [], resistances:number[] = []
  for (let i=2;i<data.length-2;i++){
    const b = data[i-1].price, c = data[i].price
    if (b < c && b < data[i-2].price && b < data[i+1].price) supports.push(b)
    if (b > c && b > data[i-2].price && b > data[i+1].price) resistances.push(b)
  }
  return { supports, resistances }
}
export function planTrade(data:{price:number}[]){
  if (!data.length) return { canEnter:false, entry:null, stop:null, partials:[] as number[] }
  const prices = data.map(d=>d.price)
  const e20 = ema(prices,20), e50 = ema(prices,50), r = rsi(prices,14)
  const { macdLine, signalLine } = macd(prices)
  const i = prices.length - 1
  const { supports } = localSR(data)
  const up = prices[i] > e20[i] && e20[i] > e50[i]
  const macdOK = macdLine[i] > signalLine[i]
  const rsiOK = (r[i] ?? 50) > 50
  if (up && macdOK && rsiOK){
    const entry = prices[i]
    const stop = supports.length ? supports.at(-1)! : entry*0.98
    const risk = Math.max(1e-9, entry - stop)
    const tp1 = entry + 1*risk, tp2 = entry + 1.8*risk, tp3 = entry + 2.5*risk
    return { canEnter:true, entry, stop, partials:[tp1,tp2,tp3] }
  }
  return { canEnter:false, entry:null, stop:null, partials:[] as number[] }
}
