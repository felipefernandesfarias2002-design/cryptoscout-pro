export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({error:'Method not allowed'});
  const PROVIDER_URL = process.env.LLM_PROVIDER_URL;
  const API_KEY = process.env.LLM_API_KEY;
  if (!PROVIDER_URL || !API_KEY) return res.status(500).json({error:'Missing LLM envs'});
  try{
    const r = await fetch(PROVIDER_URL, { method:'POST', headers:{ 'Content-Type':'application/json', 'Authorization':`Bearer ${API_KEY}` }, body: JSON.stringify(req.body||{}) })
    const txt = await r.text()
    res.status(r.status).send(txt)
  }catch(e){ res.status(500).json({error:String(e)}) }
}
