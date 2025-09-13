
# CryptoScout Pro

App de trading educacional com:
- Dashboard (EMA/RSI/MACD, plano de trade)
- Screener (Top 50 com sinal BRK/PB20/MACD+ via sparkline 7d)
- Gerenciamento de Risco
- Backtest simples (TP2 vs Stop)
- IA com proxy serverless (Vercel/Netlify)

## Rodar
```bash
npm i
npm run dev
```

## Deploy (Vercel)
- Configure `LLM_PROVIDER_URL` e `LLM_API_KEY` nas **Environment Variables** do projeto.
- O app usa `/api/llm` e `/api/market` como proxies.
