import { parseCommand } from './parse.js';
import { checkOrder } from './risk.js';
export function handle(desk, text) {
  const order = parseCommand(text);
  if (!order.ok) return { status:'rejected', error: order.error };
  const risk = checkOrder(order, { open: desk.open });
  if (!risk.allowed) return { status:'blocked', reasons: risk.reasons, order };
  try { return { status:'filled', receipt: desk.fill(order) }; } catch (e) { return { status:'rejected', error: e.message }; }
}
