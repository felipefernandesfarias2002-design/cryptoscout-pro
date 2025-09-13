import { create } from 'zustand'

type SettingsState = {
  vs: 'usd';
  asset: string;
  days: '1'|'7'|'30'|'90';
  watchlist: string[];
  llmUrl?: string;
  llmKey?: string; // nunca grave em produção, use serverless; aqui é só para dev local
  set: (s: Partial<SettingsState>) => void;
  toggleWatch: (id: string) => void;
}

export const useSettings = create<SettingsState>((set,get)=>({
  vs: 'usd',
  asset: 'bitcoin',
  days: '7',
  watchlist: ['bitcoin','ethereum','solana'],
  llmUrl: (window as any).LLM_PROVIDER_URL || '/api/llm',
  llmKey: undefined,
  set: (s)=> set(s),
  toggleWatch: (id)=> {
    const w = new Set(get().watchlist)
    if (w.has(id)) w.delete(id); else w.add(id)
    set({ watchlist: Array.from(w) })
  }
}))
