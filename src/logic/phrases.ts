export const BEATS_PER_MOVE = 8

export function roundToPhrase(beats: number): number {
  return Math.max(BEATS_PER_MOVE, Math.round(beats / BEATS_PER_MOVE) * BEATS_PER_MOVE)
}
