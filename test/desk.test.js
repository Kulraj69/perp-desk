import test from 'node:test';
import assert from 'node:assert/strict';
import { parseCommand } from '../src/parse.js';
import { checkOrder, liqDistancePct } from '../src/risk.js';
import { Desk } from '../src/engine.js';
import { handle } from '../src/voice.js';

test('parses perp command', () => {
  assert.deepEqual(parseCommand('Long SOL 3x with 2'), { ok:true, kind:'perp', side:'long', market:'SOL', leverage:3, size:2 });
  assert.equal(parseCommand('short eth at five x using 1.5').leverage, 5);
});
test('parses prediction and close', () => {
  const p = parseCommand('buy yes on fed cuts in december for 4');
  assert.equal(p.kind, 'prediction'); assert.equal(p.side, 'yes'); assert.equal(p.size, 4);
  assert.deepEqual(parseCommand('close my sol'), { ok:true, kind:'close', market:'SOL' });
});
test('rejects junk and unknown market', () => {
  assert.equal(parseCommand('').ok, false);
  assert.equal(parseCommand('hello world').ok, false);
  assert.equal(parseCommand('long doge 2x with 1').ok, false);
  assert.equal(parseCommand('long sol 0x with 1').ok, false);
});
test('risk caps', () => {
  assert.equal(checkOrder({ kind:'perp', leverage:10, size:1 }).allowed, false);
  assert.equal(checkOrder({ kind:'perp', leverage:3, size:50 }).allowed, false);
  assert.equal(checkOrder({ kind:'perp', leverage:3, size:2 }).allowed, true);
  assert.equal(checkOrder({ kind:'perp', leverage:3, size:2 }, { open:[1,2,3] }).allowed, false);
  assert.equal(liqDistancePct(4), 25);
});
test('pnl long and short, loss floored at margin', () => {
  const d = new Desk({ SOL:100 });
  handle(d, 'long sol 3x with 2');
  d.prices.SOL = 110;
  assert.equal(d.close('SOL').data.pnl, 0.6);
  handle(d, 'short sol 2x with 1'); d.prices.SOL = 200;
  assert.equal(d.close('SOL').data.pnl, -1);
});
test('handle blocks over-risk and reports', () => {
  const d = new Desk({ SOL:100 });
  const r = handle(d, 'long sol 9x with 1');
  assert.equal(r.status, 'blocked'); assert.equal(d.open.length, 0);
  assert.equal(handle(d, 'banana').status, 'rejected');
});
test('receipts deterministic memo format', () => {
  const d = new Desk({ SOL:100 });
  const r = handle(d, 'long sol 2x with 1');
  assert.match(r.receipt.memo, /^svd:[0-9a-f]{32}$/);
});

test('prediction orders price through pm-AMM and move the market', async () => {
  const { Desk } = await import('../src/engine.js'); const { handle } = await import('../src/voice.js');
  const d = new Desk({ SOL: 100 });
  const a = handle(d, 'buy yes on sol above 100 by friday for 5'); assert.equal(a.status, 'filled');
  const b = handle(d, 'buy yes on sol above 100 by friday for 5');
  assert.ok(b.receipt.data.entry > a.receipt.data.entry);
  assert.ok(b.receipt.data.yesPriceAfter > a.receipt.data.yesPriceAfter);
});
