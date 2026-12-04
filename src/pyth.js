// Read real Pyth PriceUpdateV2 accounts straight from Solana devnet RPC (no API key).
// Layout: 8 disc | 32 write_authority | verification_level (1 byte; Partial=0 adds 1 byte) | feed_id 32 | price i64 | conf u64 | expo i32 | publish_time i64
export const FEEDS = {
  SOL: { account: '7UVimffxr9ow1uXYxsr4LHAcV58mLzhmwaeKvJ1pjLiE' },
};
export function parsePriceUpdate(buf) {
  const b = Buffer.from(buf);
  let o = 8 + 32;
  const level = b[o]; o += 1; if (level === 0) o += 1;
  const feedId = b.subarray(o, o + 32).toString('hex'); o += 32;
  const price = b.readBigInt64LE(o); o += 8;
  const conf = b.readBigUInt64LE(o); o += 8;
  const expo = b.readInt32LE(o); o += 4;
  const publishTime = Number(b.readBigInt64LE(o));
  return { feedId, price: Number(price) * 10 ** expo, conf: Number(conf) * 10 ** expo, expo, publishTime };
}
export async function readPrice(sym, rpc = 'https://api.devnet.solana.com', now = () => Date.now() / 1000, maxAgeSec = 120) {
  const f = FEEDS[sym]; if (!f) throw new Error('no feed for ' + sym);
  const r = await fetch(rpc, { method:'POST', headers:{ 'content-type':'application/json' },
    body: JSON.stringify({ jsonrpc:'2.0', id:1, method:'getAccountInfo', params:[f.account, { encoding:'base64' }] }) });
  const j = await r.json();
  const v = j.result && j.result.value; if (!v) throw new Error('feed account missing');
  const p = parsePriceUpdate(Buffer.from(v.data[0], 'base64'));
  const age = now() - p.publishTime;
  if (age > maxAgeSec) throw new Error(`stale price (${Math.round(age)}s old)`);
  if (p.conf / p.price > 0.02) throw new Error('price confidence too wide');
  return { ...p, age, source: 'pyth-devnet:' + f.account };
}
