// Browser port of the paper desk: identical rules to src/engine.js, with a
// sync JS sha256 instead of node:crypto, and Buffer-free Pyth decoding.
import {sha256hex} from './sha256.js'
import {newPool, quoteSpend} from './pmamm.js'

export class DeskWeb {
  constructor(prices) { this.prices = {...prices}; this.open = []; this.log = []; this.pools = {}; this.realized = 0 }
  setPrice(sym, price) { this.prices[sym] = price }
  fill(order) {
    if (order.kind === 'close') return this.close(order.market)
    if (order.kind === 'prediction') {
      const pool = this.pools[order.market] || newPool(100)
      const q = quoteSpend(pool, order.side, order.size); this.pools[order.market] = q.next
      const pos = {...order, entry: q.avgPrice, shares: q.shares, yesPriceAfter: q.priceAfter}
      this.open.push(pos); return this.receipt('open', pos)
    }
    const entry = this.prices[order.market]
    if (order.kind === 'perp' && !entry) throw new Error('no price for ' + order.market)
    const pos = {...order, entry}
    this.open.push(pos)
    return this.receipt('open', pos)
  }
  pnl(pos) {
    if (pos.kind !== 'perp') return 0
    const move = (this.prices[pos.market] - pos.entry) / pos.entry
    const signed = pos.side === 'long' ? move : -move
    return Math.max(-pos.size, pos.size * pos.leverage * signed)
  }
  close(market) {
    const keep = [], closed = []
    for (const p of this.open) (market === 'ALL' || p.market === market ? closed : keep).push(p)
    this.open = keep
    let total = 0; for (const p of closed) total += this.pnl(p)
    this.realized += total
    return this.receipt('close', {market, closed: closed.length, pnl: Number(total.toFixed(6))})
  }
  receipt(action, data) {
    const body = JSON.stringify({action, data, n: this.log.length})
    const r = {action, data, memo: 'svd:' + sha256hex(body).slice(0, 32)}
    this.log.push(r); return r
  }
}

export function parsePriceUpdateWeb(bytes) {
  const b = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  let o = 8 + 32
  const level = b.getUint8(o); o += 1; if (level === 0) o += 1
  o += 32 // feed id
  const price = b.getBigInt64(o, true); o += 8
  const conf = b.getBigUint64(o, true); o += 8
  const expo = b.getInt32(o, true); o += 4
  const publishTime = Number(b.getBigInt64(o, true))
  return {price: Number(price) * 10 ** expo, conf: Number(conf) * 10 ** expo, expo, publishTime}
}

const FEEDS = {SOL: {account: '7UVimffxr9ow1uXYxsr4LHAcV58mLzhmwaeKvJ1pjLiE'}}

export async function readPriceWeb(sym, rpc = 'https://api.devnet.solana.com', maxAgeSec = 120) {
  const f = FEEDS[sym]; if (!f) throw new Error('no feed for ' + sym)
  const r = await fetch(rpc, {method: 'POST', headers: {'content-type': 'application/json'},
    body: JSON.stringify({jsonrpc: '2.0', id: 1, method: 'getAccountInfo', params: [f.account, {encoding: 'base64'}]})})
  const j = await r.json()
  const v = j.result && j.result.value; if (!v) throw new Error('feed account missing')
  const bin = atob(v.data[0])
  const bytes = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i)
  const p = parsePriceUpdateWeb(bytes)
  const age = Date.now() / 1000 - p.publishTime
  if (age > maxAgeSec) throw new Error(`stale price (${Math.round(age)}s old)`)
  if (p.conf / p.price > 0.02) throw new Error('price confidence too wide')
  return {...p, age, source: 'pyth-devnet:' + f.account}
}
