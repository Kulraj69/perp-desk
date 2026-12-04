// Paper trading engine. Every fill yields a receipt that can be written to Solana devnet as a memo.
import { createHash } from 'node:crypto';
export class Desk {
  constructor(prices) { this.prices = { ...prices }; this.open = []; this.log = []; this.realized = 0; }
  fill(order) {
    if (order.kind === 'close') return this.close(order.market);
    const entry = order.kind === 'perp' ? this.prices[order.market] : 0.5;
    if (order.kind === 'perp' && !entry) throw new Error('no price for ' + order.market);
    const pos = { ...order, entry };
    this.open.push(pos);
    return this.receipt('open', pos);
  }
  pnl(pos) {
    if (pos.kind !== 'perp') return 0;
    const move = (this.prices[pos.market] - pos.entry) / pos.entry;
    const signed = pos.side === 'long' ? move : -move;
    return Math.max(-pos.size, pos.size * pos.leverage * signed);
  }
  close(market) {
    const keep = [], closed = [];
    for (const p of this.open) (market === 'ALL' || p.market === market ? closed : keep).push(p);
    this.open = keep;
    let total = 0; for (const p of closed) total += this.pnl(p);
    this.realized += total;
    return this.receipt('close', { market, closed: closed.length, pnl: Number(total.toFixed(6)) });
  }
  receipt(action, data) {
    const body = JSON.stringify({ action, data, n: this.log.length });
    const r = { action, data, memo: 'svd:' + createHash('sha256').update(body).digest('hex').slice(0, 32) };
    this.log.push(r); return r;
  }
}
