export default async function handler(req, res) {
  const { kind } = req.query;
  if (kind === 'series'){
    const { id, vs='usd', days='7' } = req.query;
    const url = `https://api.coingecko.com/api/v3/coins/${id}/market_chart?vs_currency=${vs}&days=${days}&interval=hourly`;
    try{
      const r = await fetch(url);
      const j = await r.json();
      const out = (j.prices||[]).map((p, i)=>({ t: p[0], price: p[1], volume: j.total_volumes?.[i]?.[1] }));
      res.setHeader('Cache-Control','s-maxage=120, stale-while-revalidate=600');
      return res.status(200).json(out);
    }catch(e){ return res.status(500).json({error:String(e)}) }
  }
  if (kind === 'markets'){
    const { vs='usd', per='50' } = req.query;
    const url = `https://api.coingecko.com/api/v3/coins/markets?vs_currency=${vs}&order=market_cap_desc&per_page=${per}&page=1&sparkline=true&price_change_percentage=24h`;
    try{
      const r = await fetch(url);
      const j = await r.json();
      res.setHeader('Cache-Control','s-maxage=120, stale-while-revalidate=600');
      return res.status(200).json(j);
    }catch(e){ return res.status(500).json({error:String(e)}) }
  }
  return res.status(400).json({error:'invalid kind'});
}
