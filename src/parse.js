// Parse a spoken/typed trade command into a structured order. Pure, no network.
const NUM = { one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10,twenty:20 };
const toNum = (s) => { const t = String(s).toLowerCase(); return t in NUM ? NUM[t] : Number(t); };
const MARKETS = ['SOL','BTC','ETH'];

export function parseCommand(text) {
  const t = String(text || '').toLowerCase().replace(/[,$]/g, ' ').replace(/\s+/g, ' ').trim();
  if (!t) return { ok:false, error:'empty command' };
  const pm = t.match(/\b(buy|bet)\s+(yes|no)\s+(?:on\s+)?(.+?)\s+(?:for|with)\s+(\d+(?:\.\d+)?|\w+)\b/);
  if (pm) {
    const size = toNum(pm[4]);
    if (!Number.isFinite(size) || size <= 0) return { ok:false, error:'bad size' };
    return { ok:true, kind:'prediction', side:pm[2], market:pm[3].trim(), size };
  }
  const m = t.match(/\b(long|short)\s+(\w+?)\s+(?:at\s+)?(\w+?)\s*x\b.*?(?:with|using|for)\s+(\d+(?:\.\d+)?|\w+)/);
  if (m) {
    const market = m[2].toUpperCase();
    const lev = toNum(m[3]); const size = toNum(m[4]);
    if (!MARKETS.includes(market)) return { ok:false, error:`unknown market ${market}` };
    if (!Number.isFinite(lev) || lev <= 0) return { ok:false, error:'bad leverage' };
    if (!Number.isFinite(size) || size <= 0) return { ok:false, error:'bad size' };
    return { ok:true, kind:'perp', side:m[1], market, leverage:lev, size };
  }
  if (/\bclose\b/.test(t)) {
    const c = t.match(/close\s+(?:my\s+)?(\w+)/);
    return { ok:true, kind:'close', market:c ? c[1].toUpperCase() : 'ALL' };
  }
  return { ok:false, error:'could not understand command' };
}
