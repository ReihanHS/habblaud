import { describe, expect, it } from 'vitest';
import type { Dir, Pose } from '../api';
import { appearanceFromSeed } from '../index';
import { renderCar } from './car';
import { CHAR_AX, CHAR_AY, CHAR_H, CHAR_W, POSE_FRAMES } from './render';

describe('renderCar', () => {
  const a = appearanceFromSeed(3);
  const dirs: Dir[] = ['down', 'up', 'left', 'right'];

  it('desenha todas as poses e direções na folha dos personagens, apoiado no chão', () => {
    for (const dir of dirs) {
      for (const pose of Object.keys(POSE_FRAMES) as Pose[]) {
        for (let frame = 0; frame < POSE_FRAMES[pose]; frame++) {
          const s = renderCar({ appearance: a, dir, pose, frame });
          expect(s.buf.w).toBe(CHAR_W);
          expect(s.buf.h).toBe(CHAR_H);
          expect(s.ay).toBe(CHAR_AY);
          expect(s.buf.countOpaque()).toBeGreaterThan(150);
          const box = s.buf.bounds()!;
          expect(box.y + box.h).toBeGreaterThanOrEqual(CHAR_AY - 1);
        }
      }
    }
  });

  it('a direita é o espelho da esquerda', () => {
    const l = renderCar({ appearance: a, dir: 'left', pose: 'walk', frame: 1 });
    const r = renderCar({ appearance: a, dir: 'right', pose: 'walk', frame: 1 });
    expect(r.ax).toBe(CHAR_W - l.ax);
    expect(Array.from(r.buf.data)).toEqual(Array.from(l.buf.flipped().data));
  });

  it('subagentes ganham o giroflex na cor do crachá', () => {
    const sub = appearanceFromSeed(3, { sub: true });
    expect(sub.lanyard).toBeTruthy();
    const plain = renderCar({ appearance: { ...sub, lanyard: null }, dir: 'down', pose: 'stand', frame: 0 });
    const marked = renderCar({ appearance: sub, dir: 'down', pose: 'stand', frame: 0 });
    expect(marked.buf.countOpaque()).toBeGreaterThan(plain.buf.countOpaque());
  });

  it('pedir atenção levanta a bandeirinha', () => {
    const s = renderCar({ appearance: a, dir: 'down', pose: 'raise_hand', frame: 0 });
    expect(s.buf.bounds()!.y).toBeLessThan(CHAR_AY - 22);
    expect(CHAR_AX).toBe(12);
  });
});
