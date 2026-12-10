import { Unit } from './constants';

/**
 * Unit conversion used by the cost engine.
 * Each unit maps to a base unit within its family (mass → g, volume → ml, count → itself).
 */
const FACTORS: Record<Unit, { family: string; toBase: number }> = {
  g: { family: 'mass', toBase: 1 },
  kg: { family: 'mass', toBase: 1000 },
  ml: { family: 'volume', toBase: 1 },
  l: { family: 'volume', toBase: 1000 },
  tsp: { family: 'volume', toBase: 5 },
  tbsp: { family: 'volume', toBase: 15 },
  cup: { family: 'volume', toBase: 240 },
  pc: { family: 'pc', toBase: 1 },
  clove: { family: 'clove', toBase: 1 },
  pack: { family: 'pack', toBase: 1 },
  bundle: { family: 'bundle', toBase: 1 },
  can: { family: 'can', toBase: 1 },
};

/** Convert `qty` from `from` to `to`. Returns null when the units can't be converted. */
export function convert(qty: number, from: Unit, to: Unit): number | null {
  if (from === to) return qty;
  const a = FACTORS[from];
  const b = FACTORS[to];
  if (!a || !b || a.family !== b.family) return null;
  return (qty * a.toBase) / b.toBase;
}

export const round2 = (n: number) => Math.round(n * 100) / 100;
