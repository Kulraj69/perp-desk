export const LIMITS = { maxLeverage:5, maxSize:10, maxOpenPositions:3, minLiqBufferPct:15 };

// Approx liquidation distance for isolated margin: ~100/leverage percent (before fees).
export function liqDistancePct(leverage) { return 100 / leverage; }

export function checkOrder(order, state = { open:[] }, limits = LIMITS) {
  const reasons = [];
  if (order.kind === 'close') return { allowed:true, reasons };
  if (order.size > limits.maxSize) reasons.push(`size ${order.size} over cap ${limits.maxSize}`);
  if (order.kind === 'perp') {
    if (order.leverage > limits.maxLeverage) reasons.push(`leverage ${order.leverage}x over cap ${limits.maxLeverage}x`);
    if (liqDistancePct(order.leverage) < limits.minLiqBufferPct && order.leverage <= limits.maxLeverage)
      reasons.push('liquidation too close');
  }
  if (state.open.length >= limits.maxOpenPositions) reasons.push('too many open positions');
  return { allowed: reasons.length === 0, reasons };
}
