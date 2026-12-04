/**
 * Tahminsiz çözülebilirlik
 *
 * Bir bulmaca, cevap açmadan yalnızca ipucu motorunun mantık adımlarıyla baştan sona
 * çözülebiliyor mu? Günün bulmacası ve serbest oyun yalnızca bu denetimi geçen bulmacaları
 * verir: oyuncu hiçbir zaman tahmin etmek zorunda kalmaz.
 */
import type { Grid, RawGrid } from '../types/game';
import { findHint } from './hint';
import { buildGridFromRaw } from './validator';

export function solvableByLogic(puzzle: RawGrid, solution: RawGrid): boolean {
  let grid: Grid = buildGridFromRaw(puzzle);
  for (;;) {
    const hint = findHint(grid, solution);
    if (hint === null) return true;
    if (hint.kind === 'wrong' || hint.kind === 'reveal') return false;
    const { row, col, value } = hint;
    grid = grid.map((cells) =>
      cells.map((cell) => (cell.row === row && cell.col === col ? { ...cell, value } : cell)),
    );
  }
}
