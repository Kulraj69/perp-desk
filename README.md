# Perp Desk: a guardrailed voice/text trading desk for Solana perps and prediction markets

Type or say a trade ("long sol 3x with 4", "buy yes on sol above 100 by friday for 5").
The desk parses it, checks it against a risk policy, fills it on paper, and writes a hashed receipt.

## What it does (all of it runs; tests: `npm test`)
- `src/parse.js`: spoken/typed command to structured order (perp, prediction, close).
- `src/risk.js`: policy: max leverage, max size, liquidation buffer, max open positions. Blocked orders return reasons.
- `src/pyth.js`: reads the real Pyth SOL/USD price account straight from Solana devnet RPC, with staleness and confidence guards.
- `src/pmamm.js`: a static pm-AMM (Paradigm's invariant `(y-x)Phi((y-x)/L) + L phi((y-x)/L) = y`) used to price prediction-market buys with slippage. Implemented from the paper's formula; tests check the invariant, 50/50 start, price direction, slippage and round trips. Not audited and not compared against a reference implementation.
- `src/engine.js`: paper desk. Perps fill at the Pyth price; prediction buys price through the pm-AMM; every action yields a sha256 receipt.
- `src/devnet.js`: writes a receipt as a Memo-program transaction on Solana devnet (needs devnet SOL, `WRITE_RECEIPTS=1`).

Run: `npm install && npm test && node demo.mjs`

## Web demo
`web/` is a no-backend browser demo in the same language as the CLI: type a trade, watch the
risk gate, see the paper fill and its hashed receipt, with the live Pyth devnet price. Serve it
statically (`cd web && python3 -m http.server`) or host it anywhere. The browser build reimplements
the receipt hash (sync JS SHA-256, tested against node:crypto) and the Pyth account decode
(Buffer-free); parse, risk policy and pm-AMM are the repo's own files, copied verbatim.


## What is paper and what is real
- Real: the Pyth price read from devnet, the pm-AMM maths, the risk policy, the receipt hashes.
- Paper: fills. No funds, no mainnet, no custody. Devnet receipts are only attached when the burner has devnet SOL.
- Not built: a deployed on-chain program, a UI, real perp venue connectivity.

## Who it is for
People and agents that trade perps and prediction markets and want a hard risk gate between intent and execution.

## Built during the hackathon
Everything in this repo was written during the Perps and Prediction Markets hackathon (commits from Dec 4, 2026).
