// End-to-end demo: text/voice command -> parse -> risk policy -> paper fill priced from live Pyth (devnet) / pm-AMM -> receipt memo.
// Receipts are written to Solana devnet only if the burner has devnet SOL and WRITE_RECEIPTS=1.
import fs from 'node:fs';
import { Desk } from './src/engine.js'; import { handle } from './src/voice.js'; import { readPrice } from './src/pyth.js';
let sol; try { sol = await readPrice('SOL'); console.log(`live SOL/USD ${sol.price.toFixed(2)} +/-${sol.conf.toFixed(3)}, ${Math.round(sol.age)}s old, ${sol.source}`); }
catch (e) { console.log('live price unavailable:', e.message); process.exit(1); }
const desk = new Desk({ SOL: sol.price });
let kp = null;
if (process.env.WRITE_RECEIPTS === '1') { const d = await import('./src/devnet.js'); kp = await d.loadBurner(); var writeReceipt = d.writeReceipt; }
const cmds = ['long sol 3x with 4', 'long sol 20x with 4', 'short eth 2x with 3', 'buy yes on sol above 100 by friday for 5', 'buy yes on sol above 100 by friday for 5', 'buy no on sol above 100 by friday for 2', 'close sol'];
for (const c of cmds) {
  const r = handle(desk, c); const out = { cmd: c, status: r.status };
  if (r.reasons) out.reasons = r.reasons; if (r.error) out.error = r.error;
  if (r.receipt) { out.memo = r.receipt.memo; const d = r.receipt.data; if (d.yesPriceAfter) out.yesPriceAfter = +d.yesPriceAfter.toFixed(4); if (d.shares) out.shares = +d.shares.toFixed(3);
    if (kp) { try { out.devnetTx = await writeReceipt(kp, r.receipt.memo); } catch (e) { out.devnetTx = 'failed: ' + String(e.message).slice(0, 80); } } }
  console.log(JSON.stringify(out));
}
