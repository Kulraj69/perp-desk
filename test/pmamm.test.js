import test from 'node:test'; import assert from 'node:assert/strict';
import { newPool, quoteBuy, yesPrice, invariant, Phi } from '../src/pmamm.js';
test('Phi sanity', () => { assert.ok(Math.abs(Phi(0) - 0.5) < 1e-7); assert.ok(Math.abs(Phi(1.96) - 0.975) < 1e-3); });
test('new pool is 50/50 and on the invariant', () => { const p = newPool(100); assert.ok(Math.abs(yesPrice(p.x, p.y, p.L) - 0.5) < 1e-9); assert.ok(Math.abs(invariant(p.x, p.y, p.L)) < 1e-6); });
test('buying YES raises YES price, stays on invariant, cost < shares', () => {
  let p = newPool(100); const q = quoteBuy(p, 'yes', 20);
  assert.ok(q.priceAfter > 0.5 && q.priceAfter < 1); assert.ok(q.cost > 0 && q.cost < 20); assert.ok(q.avgPrice > 0.5);
  assert.ok(Math.abs(invariant(q.next.x, q.next.y, 100)) < 1e-6);
});
test('YES then NO of equal size roughly round-trips price', () => {
  let p = newPool(100); const a = quoteBuy(p, 'yes', 10); const b = quoteBuy(a.next, 'no', 10);
  assert.ok(Math.abs(b.priceAfter - 0.5) < 1e-3);
});
test('bigger buys cost more per share (slippage)', () => {
  const p = newPool(100); assert.ok(quoteBuy(p, 'yes', 40).avgPrice > quoteBuy(p, 'yes', 5).avgPrice);
});
