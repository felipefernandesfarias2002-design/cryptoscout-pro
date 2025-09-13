export async function handler(event) {
  if (event.httpMethod !== "POST") return { statusCode: 405, body: JSON.stringify({ error: "Method not allowed" }) };
  const PROVIDER_URL = process.env.LLM_PROVIDER_URL;
  const API_KEY = process.env.LLM_API_KEY;
  if (!PROVIDER_URL || !API_KEY) return { statusCode: 500, body: JSON.stringify({ error: "Missing LLM envs" }) };
  try{
    const r = await fetch(PROVIDER_URL, { method:'POST', headers:{'Content-Type':'application/json','Authorization':`Bearer ${API_KEY}`}, body: event.body||"{}" })
    const txt = await r.text()
    return { statusCode: r.status, body: txt }
  }catch(e){ return { statusCode:500, body: JSON.stringify({error:String(e)}) } }
}
