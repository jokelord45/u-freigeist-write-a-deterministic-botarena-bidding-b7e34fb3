// Deterministic duel simulation used to tune main.ts (not run by the grader).
// Same orders played twice with seats swapped; profit = bid - 3*size on a win.
const clamp = (x, lo, hi) => (x < lo ? lo : x > hi ? hi : x);
function mine(order, size, ceiling, capacity, seat) {
  const cost = 3 * size;
  if (size > capacity || ceiling <= cost) return null;
  const surplus = ceiling - cost, perUnit = surplus / size, remaining = 31 - order;
  if (perUnit < 2.6 * clamp((remaining - capacity * 0.9) / 24, 0, 1)) return null;
  let share = 0.58 + Math.min(0.18, perUnit * 0.02) + 0.1 * clamp((remaining - 2 * capacity) / 30, -1, 1);
  if (seat === 2) share -= 0.05;
  return Math.min(ceiling, cost + Math.max(1, Math.round(clamp(share, 0.35, 0.82) * surplus)));
}
let seed = 42;
const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
const baselines = {
  "cost+1": (o, s, c, cap) => (s <= cap && c > 3 * s ? 3 * s + 1 : null),
  "shade35": (o, s, c, cap) => (s <= cap && c > 3 * s ? 3 * s + Math.max(1, Math.round(0.35 * (c - 3 * s))) : null),
  "shade50": (o, s, c, cap) => (s <= cap && c > 3 * s ? 3 * s + Math.max(1, Math.round(0.5 * (c - 3 * s))) : null),
  "shade75": (o, s, c, cap) => (s <= cap && c > 3 * s ? 3 * s + Math.max(1, Math.round(0.75 * (c - 3 * s))) : null),
  ceiling: (o, s, c, cap) => (s <= cap && c > 3 * s ? c : null),
  selective: (o, s, c, cap) => (s <= cap && c > 3 * s && (c - 3 * s) / s >= (o <= 20 ? 2 : 0.5) ? 3 * s + Math.max(1, Math.round(0.45 * (c - 3 * s))) : null),
};
for (const [name, opp] of Object.entries(baselines)) {
  seed = 42;
  let myProfit = 0, oppProfit = 0, myWins = 0, oppWins = 0;
  for (let match = 0; match < 2000; match++) {
    const orders = Array.from({ length: 30 }, () => [1 + Math.floor(rnd() * 5), 8 + Math.floor(rnd() * 21)]);
    for (const swap of [0, 1]) {
      let myCap = 24, oppCap = 24;
      orders.forEach(([size, ceiling], i) => {
        const mySeat = swap ? 2 : 1;
        const b = mine(i + 1, size, ceiling, myCap, mySeat);
        const o = opp(i + 1, size, ceiling, oppCap, 3 - mySeat);
        if (b === null && o === null) return;
        if (o === null || (b !== null && (b < o || (b === o && mySeat === 1)))) {
          myCap -= size; myProfit += b - 3 * size; myWins++;
        } else { oppCap -= size; oppProfit += o - 3 * size; oppWins++; }
      });
    }
  }
  console.log(name, "myProfit/duelPair", (myProfit / 2000).toFixed(1), "opp", (oppProfit / 2000).toFixed(1),
    "myWins", (myWins / 2000).toFixed(1), "oppWins", (oppWins / 2000).toFixed(1));
}
