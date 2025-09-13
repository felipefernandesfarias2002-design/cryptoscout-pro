export async function handler(event) {
  const params = new URLSearchParams(event.queryStringParameters||{})
  const kind = params.get('kind')
  if (kind === 'series'){
    const id = params.get('id'); const vs = params.get('vs')||'usd'; const days = params.get('days')||'7'
    const url = `https://api.coingecko.com/api/v3/coins/${id}/market_chart?vs_currency=${vs}&days=${days}&interval=hourly`
    const r = await fetch(url); const j = await r.json();
    const out = (j.prices||[]).map((p, i)=>({ t: p[0], price: p[1], volume: j.total_volumes?.[i]?.[1] }));
    return { statusCode:200, body: JSON.stringify(out), headers:{'Cache-Control':'public, max-age=120'} }
  }
  if (kind === 'markets'){
    const vs = params.get('vs')||'usd'; const per = params.get('per')||'50'
    const url = `https://api.coingecko.com/api/v3/coins/markets?vs_currency=${vs}&order=market_cap_desc&per_page=${per}&page=1&sparkline=true&price_change_percentage=24h`
    const r = await fetch(url); const j = await r.json();
    return { statusCode:200, body: JSON.stringify(j), headers:{'Cache-Control':'public, max-age=120'} }
  }
  return { statusCode:400, body: JSON.stringify({error:'invalid kind'}) }
}
