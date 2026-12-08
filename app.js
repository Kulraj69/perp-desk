import {parseCommand} from './parse.js'
import {checkOrder} from './risk.js'
import {DeskWeb, readPriceWeb} from './desk-web.js'

const priceEl = document.getElementById('sol-price')
const metaEl = document.getElementById('price-meta')
const banner = document.getElementById('banner')
const form = document.getElementById('desk-form')
const cmd = document.getElementById('cmd')
const positionsEl = document.getElementById('positions')
const receiptsEl = document.getElementById('receipts')

const desk = new DeskWeb({})
let price = null

async function refreshPrice() {
  try {
    const p = await readPriceWeb('SOL', 'https://api.devnet.solana.com', 1800)
    price = p.price
    desk.setPrice('SOL', p.price)
    priceEl.textContent = `SOL $${p.price.toFixed(2)}`
    metaEl.textContent = `Pyth devnet · ${Math.round(p.age)}s old · conf ±$${p.conf.toFixed(3)}`
  } catch (err) {
    priceEl.textContent = 'SOL —'
    metaEl.textContent = `price unavailable: ${err.message}`
  }
}

function showBanner(text) {
  banner.textContent = text
  banner.style.display = text ? 'block' : 'none'
}

function fmt(n, d = 2) { return Number(n).toFixed(d) }

function render() {
  positionsEl.replaceChildren()
  for (const p of desk.open) {
    const row = document.createElement('div')
    row.className = 'row'
    const line = document.createElement('div')
    line.className = 'pos-line'
    const what = document.createElement('span')
    const pnlEl = document.createElement('span')
    if (p.kind === 'prediction') {
      what.textContent = `${p.side.toUpperCase()} · ${p.market}`
      pnlEl.textContent = `${fmt(p.shares, 1)} shares @ ${fmt(p.entry, 3)}`
      pnlEl.className = 'meta'
    } else {
      what.textContent = `${p.side.toUpperCase()} ${p.market} ${p.leverage}x · $${p.size}`
      const pnl = desk.pnl(p)
      pnlEl.textContent = `${pnl >= 0 ? '+' : ''}$${fmt(pnl, 4)}`
      pnlEl.className = pnl >= 0 ? 'pnl-up' : 'pnl-down'
    }
    const meta = document.createElement('div')
    meta.className = 'meta'
    meta.textContent = p.kind === 'prediction' ? `pm-AMM fill · cost $${p.size}` : `entry $${fmt(p.entry)}`
    line.append(what, pnlEl)
    row.append(line, meta)
    positionsEl.append(row)
  }
  receiptsEl.replaceChildren()
  for (const r of [...desk.log].reverse().slice(0, 12)) {
    const row = document.createElement('div')
    row.className = 'row'
    const line = document.createElement('div')
    line.textContent = r.action === 'open'
      ? `OPEN ${r.data.kind === 'prediction' ? r.data.side.toUpperCase() + ' ' + r.data.market : r.data.side.toUpperCase() + ' ' + r.data.market + ' ' + r.data.leverage + 'x'}`
      : `CLOSE ${r.data.market} · ${r.data.closed} position(s) · pnl ${r.data.pnl >= 0 ? '+' : ''}$${fmt(r.data.pnl, 4)}`
    const memo = document.createElement('div')
    memo.className = 'memo'
    memo.textContent = r.memo
    row.append(line, memo)
    receiptsEl.append(row)
  }
}

function handle(text) {
  const order = parseCommand(text)
  if (!order.ok) { showBanner(`Could not parse: ${order.error}`); return }
  if (order.kind !== 'close') {
    const verdict = checkOrder(order, {open: desk.open})
    if (!verdict.allowed) { showBanner(`Blocked by risk policy: ${verdict.reasons.join('; ')}`); render(); return }
  }
  try {
    desk.fill(order)
    showBanner('')
  } catch (err) {
    showBanner(err.message)
  }
  render()
}

form.addEventListener('submit', ev => {
  ev.preventDefault()
  if (!cmd.value.trim()) return
  handle(cmd.value)
  cmd.value = ''
})
for (const b of document.querySelectorAll('.examples button')) {
  b.addEventListener('click', () => { cmd.value = b.dataset.cmd; handle(b.dataset.cmd); cmd.value = '' })
}

void refreshPrice()
setInterval(() => void refreshPrice(), 20000)
render()

// #demo: run a scripted sequence for screenshots and recordings.
if (location.hash === '#demo') {
  setTimeout(() => {
    handle('long sol 3x with 4')
    handle('buy yes on sol above 200 by friday for 5')
    handle('long sol 9x with 4')
  }, 1200)
}
