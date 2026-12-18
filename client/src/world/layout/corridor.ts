// Rua principal da cidade (antigo corredor): atravessa de oeste a leste entre os prédios, com calçadas,
// faixa central tracejada, bebedouros, bancos e plantas.
import { COL_W, coreCols, CORRIDOR_H, CORRIDOR_Y } from '../constants';
import { AreaBuilder } from './builder';
import type { AreaLayout } from './types';

export const CORRIDOR_ID = 'core:corredor';

/** Linha do corredor (tile y absoluto) da porta de vidro automática a oeste: CORRIDOR_Y + 2. O tile (0, linha) segue bloqueado. */
export const ENTRANCE_ROW = CORRIDOR_Y + 2;

const TALL = ['ficus', 'palm', 'monstera', 'bonsai'] as const;
const SMALL = ['fern', 'succulent', 'flower'] as const;

export function layoutCorridor(cols: number): AreaLayout {
  const w = cols * COL_W;
  const b = new AreaBuilder(CORRIDOR_ID, 'corridor', { x: 0, y: CORRIDOR_Y, w, h: CORRIDOR_H });
  // calçadas junto às fachadas e asfalto no meio, com a faixa central tracejada
  b.floor('sidewalk', 0, 0, w, 1, 501);
  b.floor('street', 0, 1, w, 1, 502);
  b.floor('street_line', 0, 2, w, 1, 503);
  b.floor('street', 0, 3, w, 1, 504);
  b.floor('sidewalk', 0, CORRIDOR_H - 1, w, 1, 505);
  b.walk(1, 0, w - 2, CORRIDOR_H);

  const core = coreCols();
  for (let c = 0; c < cols; c++) {
    const x = c * COL_W;
    const last = c === cols - 1;
    if (c === 0) {
      b.furn('plant_tall', x + 2, 4, 'palm', { order: 0.5 });
      b.furn('plant_small', x + 13, 4, 'flower', { order: 0.5 });
    } else if (c < core) {
      const bench = b.furn('bench', x + 2, 0, undefined, { order: 0.5 });
      for (let i = 0; i < 2; i++) b.seat('bench', 'bench', x + 2 + i, 0, 'down', undefined, { noFurniture: true, furnitureId: bench });
      b.furn('plant_tall', x + 13, 0, 'monstera', { order: 0.5 });
    } else {
      // colunas de projeto alternam: bebedouro (pares) e banco de espera (ímpares)
      const k = c - core;
      if (k % 2 === 0) {
        b.furn('water_cooler', x + 3, 0, undefined, { order: 0.5 });
        b.spot('water', x + 3, 1, 'up', { dy: -3 });
        b.furn('plant_small', x + 4, 0, SMALL[k % SMALL.length], { order: 0.5 });
      } else {
        const bench = b.furn('bench', x + 11, 0, undefined, { order: 0.5 });
        for (let i = 0; i < 2; i++) b.seat('bench', 'bench', x + 11 + i, 0, 'down', undefined, { noFurniture: true, furnitureId: bench });
        b.furn('plant_tall', x + 13, 0, TALL[k % TALL.length], { order: 0.5 });
      }
      if (k % 2 === 1) b.furn('plant_small', x + 12, 4, SMALL[(k + 1) % SMALL.length], { order: 0.5 });
    }
    // planta alta onde as paredes das salas se encontram (uma coluna sim, outra não)
    if (!last && c % 2 === 1) b.furn('plant_tall', x + 15, 4, TALL[(c + 1) % TALL.length], { order: 0.5 });
    // pontos de conversa no meio do corredor
    b.spot('talk', x + 5, 2, 'right', { group: `talk:corredor:${c}`, dx: -1 });
    b.spot('talk', x + 6, 2, 'left', { group: `talk:corredor:${c}`, dx: 1 });
  }
  return b.build();
}
