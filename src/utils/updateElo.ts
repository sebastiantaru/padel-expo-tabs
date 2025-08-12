// src\utils\updateElo.ts
// Utility to update Elo with min/max bounds
export function updateElo(current: number, expected: number, actual: number, K = 32): number {
    const raw = current + K * (actual - expected);
    const minElo = 800;
    const maxElo = 2400;
    return Math.max(minElo, Math.min(maxElo, Math.round(raw)));
}
