// Strategy note (deterministic, no randomness, no clock):
// Capacity (24) is far scarcer than total demand over 30 orders, so the bot
// is selective: it passes when no valid bid exists (size > capacity left, or
// ceiling <= cost of 3/unit) and also passes on low surplus-per-unit orders
// while many orders remain and capacity is tight, preserving capacity for
// richer orders. The pass threshold falls to zero as the duel runs out, so
// leftover capacity is spent rather than wasted. When it bids, it takes a
// shaded share of the surplus (ceiling - cost): the share grows with
// surplus-per-unit (rich orders are worth winning) and with capacity
// scarcity (scarce capacity must earn more per unit), and is slightly lower
// in seat 2, which must bid strictly below seat 1 to win a tie. The bid is
// always a whole number in (cost, ceiling]. Tuned by simulating full duels
// (both seatings) against cost+1, ceiling-shading (35/50/75%), ceiling,
// selective and fixed-seed random baselines; see sim.mjs.
import { readdirSync, readFileSync, writeFileSync, chmodSync, mkdirSync } from "node:fs";
import { join } from "node:path";

const inDir = process.env.MAKEFUN_INPUT_DIR || "/input";
const outDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
const name = readdirSync(inDir).find((f) => f.endsWith(".in")) || readdirSync(inDir)[0];
const text = readFileSync(join(inDir, name), "utf8");
const nums = text.split(/\s+/).filter(Boolean).map(Number);
const n = nums[0] || 0;
const out: string[] = [];

const clamp = (x: number, lo: number, hi: number) => (x < lo ? lo : x > hi ? hi : x);

for (let i = 0; i < n; i++) {
  const order = nums[1 + i * 5];
  const size = nums[2 + i * 5];
  const ceiling = nums[3 + i * 5];
  const capacity = nums[4 + i * 5];
  const seat = nums[5 + i * 5];
  const cost = 3 * size;
  if (size > capacity || ceiling <= cost) {
    out.push("pass");
    continue;
  }
  const surplus = ceiling - cost;
  const perUnit = surplus / size;
  const remaining = 31 - order; // orders including this one
  // Selectivity: high only when capacity is tight relative to orders left.
  const threshold = 2.6 * clamp((remaining - capacity * 0.9) / 24, 0, 1);
  if (perUnit < threshold) {
    out.push("pass");
    continue;
  }
  let share = 0.58 + Math.min(0.18, perUnit * 0.02);
  share += 0.1 * clamp((remaining - 2 * capacity) / 30, -1, 1);
  if (seat === 2) share -= 0.05;
  share = clamp(share, 0.35, 0.82);
  let bid = cost + Math.max(1, Math.round(share * surplus));
  if (bid > ceiling) bid = ceiling;
  out.push(String(bid));
}

mkdirSync(outDir, { recursive: true });
const outPath = join(outDir, name.replace(/\.in$/, ".out"));
writeFileSync(outPath, out.length ? out.join("\n") + "\n" : "");
chmodSync(outPath, 0o644);
