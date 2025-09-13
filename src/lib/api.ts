export type SeriesPoint = { t:number; price:number; volume?:number }
export async function fetchSeries(id: string, vs: string, days: string): Promise<SeriesPoint[]>{
  const r = await fetch(`/api/market?kind=series&id=${encodeURIComponent(id)}&vs=${vs}&days=${days}`)
  if (!r.ok) throw new Error('Falha ao buscar série')
  return await r.json()
}
export async function fetchMarketsTop(vs='usd', per=50){
  const r = await fetch(`/api/market?kind=markets&vs=${vs}&per=${per}`)
  if (!r.ok) throw new Error('Falha ao buscar mercados')
  return await r.json() as any[]
}
export async function askLLM(prompt: string): Promise<string|null>{
  try{
    const r = await fetch('/api/llm', { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ model:'gpt-4o-mini', messages:[{role:'user', content: prompt}], temperature: 0.2 }) })
    if (!r.ok) return null
    const j = await r.json()
    return j.choices?.[0]?.message?.content ?? null
  }catch{ return null }
}
