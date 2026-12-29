/**
 * Exact binomial coefficients C(n, k) precomputed using Pascal's triangle
 * in both floating-point (for fast hypergeometric ratios) and BigInt (for exact DP sums).
 */

const MAX_PRECOMPUTED = 120;

const combFloatTable: number[][] = [];
const combBigIntTable: bigint[][] = [];

function initTables() {
  if (combFloatTable.length > 0) return;

  for (let n = 0; n <= MAX_PRECOMPUTED; n++) {
    const fRow = new Array<number>(n + 1);
    const bRow = new Array<bigint>(n + 1);
    fRow[0] = 1;
    fRow[n] = 1;
    bRow[0] = 1n;
    bRow[n] = 1n;

    for (let k = 1; k < n; k++) {
      fRow[k] = combFloatTable[n - 1][k - 1] + combFloatTable[n - 1][k];
      bRow[k] = combBigIntTable[n - 1][k - 1] + combBigIntTable[n - 1][k];
    }

    combFloatTable.push(fRow);
    combBigIntTable.push(bRow);
  }
}

initTables();

export function combFloat(n: number, k: number): number {
  if (k < 0 || k > n) return 0;
  if (n <= MAX_PRECOMPUTED) {
    return combFloatTable[n][k];
  }
  const r = Math.min(k, n - k);
  let res = 1;
  for (let i = 1; i <= r; i++) {
    res = (res * (n - r + i)) / i;
  }
  return res;
}

export function combBigInt(n: number, k: number): bigint {
  if (k < 0 || k > n) return 0n;
  if (n <= MAX_PRECOMPUTED) {
    return combBigIntTable[n][k];
  }
  const r = Math.min(k, n - k);
  let res = 1n;
  for (let i = 1; i <= r; i++) {
    res = (res * BigInt(n - r + i)) / BigInt(i);
  }
  return res;
}

/**
 * Safely divides two potentially huge BigInts into a double-precision float in [0, 1].
 */
export function bigIntRatio(numerator: bigint, denominator: bigint): number {
  if (denominator <= 0n || numerator <= 0n) return 0;
  if (numerator >= denominator) return 1;
  // Scale by 1e15 for full IEEE-754 double precision
  const SCALE = 1_000_000_000_000_000n;
  const scaled = (numerator * SCALE) / denominator;
  return Number(scaled) / 1e15;
}
