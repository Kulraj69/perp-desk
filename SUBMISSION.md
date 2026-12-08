# Perp Desk — a guardrailed voice/text trading desk for Solana perps and prediction markets

**One-liner:** Type or say a trade; the desk parses it, enforces a hard risk policy, fills it on paper at real Pyth devnet prices, and writes a hashed receipt to Solana devnet.

## The problem
Trading agents and LLM-driven desks turn natural language into orders. Between intent and execution there is usually no enforced risk gate: leverage caps, size limits and liquidation buffers live in prompts, not code. Prompts drift; code does not.

## What Perp Desk does
- Parses spoken/typed commands ("long sol 3x with 4", "buy yes on sol above 100 by friday for 5") into structured perp or prediction orders (src/parse.js).
- Enforces a written risk policy: max leverage, max size, liquidation buffer, max open positions. Blocked orders come back with explicit reasons, never silently resized (src/risk.js).
- Reads the real Pyth SOL/USD price account from Solana devnet RPC, with staleness and confidence guards (src/pyth.js).
- Prices prediction-market buys through a static pm-AMM implementing Paradigm's invariant (y−x)Φ((y−x)/L) + Lφ((y−x)/L) = y, with slippage and round-trip tests (src/pmamm.js).
- Fills on paper and writes a sha256 receipt per action; receipts can be anchored to Solana devnet via the Memo program (src/engine.js, src/devnet.js).

## What is real and what is paper
Real: Pyth price reads from devnet, the pm-AMM mathematics, the risk policy, receipt hashing, devnet Memo anchoring. Paper: fills — no funds, no mainnet, no custody, no deployed on-chain program, no real venue connectivity. The pm-AMM is implemented from the paper's formula and tested against the invariant; it is not audited and has not been compared against a reference implementation.

## Tracks and bounties
- Main track: Perps and Prediction Markets.
- pm-AMM bounty: src/pmamm.js is a from-scratch implementation of the pm-AMM invariant with tests covering the invariant itself, 50/50 initialization, price direction, slippage growth and round trips.

## Repo, demo, video
- Repo: https://github.com/Kulraj69/perp-desk (17/17 tests, `npm test`)
- Demo script: `node demo.mjs` (end-to-end: parse → risk → Pyth price → paper fill → receipt)
- Hosted demo: https://kulraj69.github.io/perp-desk/ (live Pyth devnet price, risk gate, paper fills, hashed receipts)
- On-chain receipts: Memo-program transactions on Solana devnet, e.g. https://explorer.solana.com/tx/5McAcMCLh7jCWTTJ2VCrqMW8mAQzyvFx2xSWzdqTwVGTYuAXVckhmpiwYCzmQTg5P6Dwm2B1dzr9DJppYttWGgB8?cluster=devnet (receipts anchored from the desk run)

## Built during the hackathon
All code was written during the hackathon window (first commit Dec 4, 2026). Devnet only; a funded burner key paid nothing.
