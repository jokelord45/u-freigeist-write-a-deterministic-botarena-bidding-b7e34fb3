// Deterministic BotArena bidding strategy.
//
// Note on how it chooses: cost is 3 points per capacity unit, so a bid
// must lie in (3*size, ceiling] and the order must fit the capacity
// left; otherwise pass. Capacity (24 units over 30 orders) is the scarce
// resource, so early in a duel the bot only spends it on orders whose
// surplus per unit (ceiling/size - 3) is decent, and it relaxes that bar
// as the orders run out. When it bids it shades: it asks for cost plus a
// share of the surplus, the share growing when capacity is scarce
// relative to the orders left, and it bids one point keener from seat 2
// because seat 1 wins equal bids. No randomness and no clock, so the
// same input file always produces the same answer bytes.
import { readdirSync, readFileSync, writeFileSync, chmodSync, mkdirSync } from "node:fs";
import { join } from "node:path";

const COST_PER_UNIT = 3;
const TOTAL_ORDERS = 30;

interface Moment {
  order: number;
  size: number;
  ceiling: number;
  capacity: number;
  seat: number;
}

function decide(m: Moment): string {
  const cost = COST_PER_UNIT * m.size;
  if (m.size > m.capacity) return "pass";
  if (m.ceiling <= cost) return "pass";

  const ordersLeft = TOTAL_ORDERS - m.order + 1;
  const surplusPerUnit = m.ceiling / m.size - COST_PER_UNIT;
  // Revision 1: a fixed bar passed on too many mid-duel orders in the
  // every-combination test (1920 bids of 2001 valid). Scale the bar by
  // how tight capacity is against the orders left, so it only bites
  // when capacity really is scarce, and vanishes late in the duel.
  const tightness = Math.max(0, 1 - m.capacity / (2 * ordersLeft));
  // Revision 2: never let selectivity waste capacity at the end — with
  // five or fewer orders left, or capacity enough for every remaining
  // order at average size, bid on anything valid.
  const bar =
    ordersLeft <= 5 || m.capacity >= 3 * ordersLeft
      ? 0
      : 1.6 * tightness * (ordersLeft / TOTAL_ORDERS);
  if (surplusPerUnit < bar) return "pass";

  // Shade: share of the surplus above cost, keener when capacity is
  // plentiful relative to the orders left, greedier when it is scarce,
  // and a little greedier still on rich orders worth winning.
  const scarcity = ordersLeft / Math.max(1, m.capacity);
  let share = 0.35 + 0.1 * Math.min(2, scarcity) + Math.min(0.12, surplusPerUnit * 0.02);
  if (m.seat === 2) share -= 0.08;
  let bid = cost + 1 + Math.floor((m.ceiling - cost - 1) * share);
  if (bid <= cost) bid = cost + 1;
  if (bid > m.ceiling) bid = m.ceiling;
  return String(bid);
}

function main(): void {
  const inDir = process.env.MAKEFUN_INPUT_DIR || "/input";
  const outDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
  const name = readdirSync(inDir).find((f) => f.endsWith(".in"));
  if (!name) throw new Error("no .in file in input dir");
  const text = readFileSync(join(inDir, name), "utf8");
  const lines = text.split("\n").filter((l) => l.trim().length > 0);
  const n = Number(lines[0]);
  const answers: string[] = [];
  for (let i = 0; i < n; i++) {
    const [order, size, ceiling, capacity, seat] = lines[i + 1]
      .trim()
      .split(/\s+/)
      .map(Number);
    answers.push(decide({ order, size, ceiling, capacity, seat }));
  }
  mkdirSync(outDir, { recursive: true });
  const outPath = join(outDir, name.replace(/\.in$/, ".out"));
  writeFileSync(outPath, answers.join("\n") + "\n", "utf8");
  chmodSync(outPath, 0o644);
}

main();
