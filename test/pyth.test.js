import test from 'node:test';
import assert from 'node:assert/strict';
import { parsePriceUpdate, readPrice } from '../src/pyth.js';

// Real devnet account bytes captured Dec 4 2026 (SOL/USD PriceUpdateV2, 134 bytes).
const FIX = 'IvEjY51+9M1gMUcENA3t3zcf1CRyFI8kjp0abRpesqw6zYt/1dayQwHvDYtv2izrpB2hXUCV0do5Kg0vjtDGx7wPTPrIwoC1bY91IYsBAAAAOKUoAAAAAAD4////NrUSawAAAAA1tRJrAAAAAERyzo0BAAAAy7ktAAAAAABIz40fAAAAAAA=';
test('parses a real captured Pyth account', () => {
  const p = parsePriceUpdate(Buffer.from(FIX, 'base64'));
  assert.equal(p.feedId, 'ef0d8b6fda2ceba41da15d4095d1da392a0d2f8ed0c6c7bc0f4cfac8c280b56d');
  assert.equal(p.expo, -8);
  assert.ok(p.price > 1 && p.price < 1000);
  assert.ok(p.conf > 0 && p.conf < p.price);
});
function mockFetch(data) {
  globalThis.fetch = async () => ({ json: async () => ({ result:{ value:{ data:[data, 'base64'] } } }) });
}
test('rejects a stale price', async () => {
  mockFetch(FIX);
  const p = parsePriceUpdate(Buffer.from(FIX, 'base64'));
  await assert.rejects(readPrice('SOL', 'x', () => p.publishTime + 10_000), /stale/);
});
test('accepts fresh price and reports source', async () => {
  mockFetch(FIX);
  const p = parsePriceUpdate(Buffer.from(FIX, 'base64'));
  const r = await readPrice('SOL', 'x', () => p.publishTime + 5);
  assert.match(r.source, /^pyth-devnet:/);
});
test('unknown symbol throws', async () => { await assert.rejects(readPrice('DOGE'), /no feed/); });
