// Personagens em forma de carrinho (tema "cidade de estrada"): puro, desenha num PixelBuf.
// Mesma folha dos personagens humanos (24x34, âncora (12, 31) no chão), então o resto do escritório
// (caminhos, cadeiras, balões) continua funcionando sem mudanças. Desenho original: olhos nos faróis e
// a grade do radiador como boca.
import type { Appearance, CharacterFrameRequest, Pose } from '../api';
import { luminance, mix, ramp, shade, type Ramp } from '../core/color';
import { PixelBuf } from '../core/pixbuf';
import type { BufSprite } from '../core/sprite';
import { CHAR_AX, CHAR_AY, CHAR_H, CHAR_W } from './render';

interface CarPal {
  body: Ramp;
  acc: Ramp;
  hub: string;
  tire: string;
  tireLt: string;
  glass: string;
  glassHi: string;
  eye: string;
  pupil: string;
  mouth: string;
  chrome: string;
}

const palCache = new Map<Appearance, CarPal>();

function paletteOf(a: Appearance): CarPal {
  let p = palCache.get(a);
  if (p) return p;
  // Carros muito escuros ficam sem contraste com o contorno: clareia um pouco.
  const bodyBase = luminance(a.top) < 0.18 ? mix(a.top, '#ffffff', 0.2) : a.top;
  p = {
    body: ramp(bodyBase, 0.09),
    acc: ramp(a.topAccent, 0.08),
    hub: mix(a.shoes, '#d9dde4', 0.55),
    tire: '#2b2a33',
    tireLt: '#4a4954',
    glass: '#a9d8ec',
    glassHi: '#e8f7fd',
    eye: '#fbfbf6',
    pupil: mix(a.eyes, '#1d1826', 0.35),
    mouth: shade(bodyBase, -0.42),
    chrome: '#c9ced8',
  };
  palCache.set(a, p);
  return p;
}

type Face = 'open' | 'closed' | 'half' | 'happy';

function faceOf(pose: Pose, frame: number): { eyes: Face; mouthOpen: boolean } {
  switch (pose) {
    case 'sleep':
      return { eyes: 'closed', mouthOpen: false };
    case 'sulk':
      return { eyes: 'half', mouthOpen: false };
    case 'laugh':
      return { eyes: 'happy', mouthOpen: true };
    case 'cheer':
      return { eyes: 'happy', mouthOpen: frame % 2 === 1 };
    case 'talk':
    case 'rps':
      return { eyes: 'open', mouthOpen: frame % 2 === 1 };
    case 'stand':
    case 'wait':
      // Piscada lenta no segundo quadro do "respirar".
      return { eyes: frame % 2 === 1 && pose === 'wait' ? 'half' : 'open', mouthOpen: false };
    default:
      return { eyes: 'open', mouthOpen: false };
  }
}

/** Deslocamento do corpo (suspensão) por pose/quadro. Rodas ficam no chão, exceto no pulinho. */
function motionOf(pose: Pose, frame: number): { body: number; hop: number; dx: number; busy: boolean } {
  const odd = frame % 2 === 1;
  switch (pose) {
    case 'walk':
      return { body: odd ? -1 : 0, hop: 0, dx: 0, busy: false };
    case 'run':
      return { body: odd ? -1 : 0, hop: 0, dx: 0, busy: true };
    case 'cheer':
      return { body: 0, hop: odd ? -3 : 0, dx: 0, busy: false };
    case 'laugh':
      return { body: odd ? 1 : 0, hop: 0, dx: odd ? 1 : 0, busy: false };
    case 'sleep':
    case 'sulk':
      return { body: 1, hop: 0, dx: 0, busy: false };
    case 'type':
    case 'use':
    case 'game':
    case 'play':
    case 'read':
      // Motor ligado: o corpo vibra e solta fumacinha.
      return { body: odd ? 1 : 0, hop: 0, dx: 0, busy: true };
    case 'stand':
    case 'sit':
    case 'wait':
      return { body: odd ? 1 : 0, hop: 0, dx: 0, busy: false };
    default:
      return { body: 0, hop: 0, dx: 0, busy: false };
  }
}

// ---------------------------------------------------------------- peças

function wheelSide(b: PixelBuf, cx: number, cy: number, p: CarPal, spin: number): void {
  b.ellipse(cx, cy, 3.2, 3.2, p.tire);
  b.rect(Math.round(cx) - 1, Math.round(cy) - 1, 2, 2, p.hub);
  // Raio que gira: indica movimento.
  const spokes: readonly [number, number][] = [[0, -2], [2, 0], [0, 1], [-2, 0]];
  const [sx, sy] = spokes[spin % 4];
  b.set(Math.round(cx) + sx - (sx > 0 ? 1 : 0), Math.round(cy) + sy, p.tireLt);
}

function eye(b: PixelBuf, x: number, y: number, w: number, face: Face, p: CarPal, look: number): void {
  // Farol-olho: w x 3 px, com pupila que olha para `look` (-1 esquerda, 0 frente, 1 direita).
  if (face === 'closed') {
    b.hline(x, x + w - 1, y + 1, p.mouth);
    return;
  }
  if (face === 'happy') {
    b.hline(x + 1, x + w - 2, y, p.mouth);
    b.set(x, y + 1, p.mouth);
    b.set(x + w - 1, y + 1, p.mouth);
    return;
  }
  b.rect(x, y, w, 3, p.eye);
  const px = x + Math.floor((w - 1) / 2) + (look < 0 ? -1 : look > 0 ? 1 : 0);
  b.rect(Math.max(x, Math.min(x + w - 2, px)), y + 1, 2, 2, p.pupil);
  if (face === 'half') b.hline(x, x + w - 1, y, shade(p.body.base, -0.15));
}

function antennaFlag(b: PixelBuf, x: number, top: number, p: CarPal, frame: number): void {
  b.vline(x, top, top + 7, '#5b5f6c');
  const wave = frame % 2 === 0;
  b.rect(x + 1, top, 4, 3, p.acc.base);
  b.set(x + (wave ? 4 : 3), top + (wave ? 0 : 3), p.acc.lt);
  b.set(x + 1, top, p.acc.lt);
}

function beacon(b: PixelBuf, cx: number, top: number, color: string): void {
  b.rect(cx - 1, top, 3, 2, color);
  b.set(cx, top, mix(color, '#ffffff', 0.5));
}

function santaHat(b: PixelBuf, cx: number, top: number): void {
  b.rect(cx - 3, top + 2, 7, 1, '#f4f4f4');
  b.rect(cx - 2, top, 5, 2, '#d23a3a');
  b.rect(cx + 1, top - 1, 2, 1, '#d23a3a');
  b.set(cx + 3, top - 1, '#f4f4f4');
}

function puff(b: PixelBuf, x: number, y: number, frame: number): void {
  const c = 'rgba(214,218,226,0.85)';
  if (frame % 2 === 0) {
    b.rect(x, y, 2, 2, c);
  } else {
    b.rect(x + 1, y - 1, 2, 2, c);
    b.set(x + 3, y - 2, 'rgba(214,218,226,0.55)');
  }
}

// ---------------------------------------------------------------- vistas

/** De lado, frente para a ESQUERDA (a direita é o espelho). */
function drawSide(b: PixelBuf, req: CharacterFrameRequest, p: CarPal): void {
  const { pose, frame } = req;
  const m = motionOf(pose, frame);
  const f = faceOf(pose, frame);
  const g = m.hop; // chão (rodas)
  const y0 = m.body + m.hop; // corpo
  const x0 = m.dx;
  const B = p.body;

  // Cabine (teto + vidros), traseira mais alta que o capô.
  b.rect(x0 + 8, y0 + 15, 11, 1, B.lt);
  b.rect(x0 + 7, y0 + 16, 13, 5, B.base);
  b.rect(x0 + 9, y0 + 16, 4, 4, p.glass); // para-brisa lateral
  b.rect(x0 + 14, y0 + 16, 4, 4, p.glass);
  b.set(x0 + 9, y0 + 16, p.glassHi);
  b.set(x0 + 14, y0 + 16, p.glassHi);
  // Coluna inclinada do para-brisa (canto da frente arredondado).
  b.clear(x0 + 7, y0 + 16);

  // Carroceria.
  b.rect(x0 + 1, y0 + 21, 22, 6, B.base);
  b.hline(x0 + 2, x0 + 22, y0 + 21, B.lt);
  b.hline(x0 + 1, x0 + 22, y0 + 26, B.dk);
  b.hline(x0 + 6, x0 + 21, y0 + 23, p.acc.base); // faixa
  // Para-choques.
  b.rect(x0 + 0, y0 + 25, 2, 2, p.chrome);
  b.rect(x0 + 22, y0 + 25, 2, 2, p.chrome);
  // Lanterna traseira.
  b.set(x0 + 22, y0 + 22, '#e0484a');

  // Rosto: farol-olho e grade-boca na frente.
  eye(b, x0 + 1, y0 + 21, 4, f.eyes, p, -1);
  if (f.mouthOpen) {
    b.rect(x0 + 1, y0 + 24, 3, 2, '#7a2e35');
  } else {
    b.hline(x0 + 1, x0 + 3, y0 + 25, p.mouth);
  }

  // Rodas (giram ao andar).
  const moving = pose === 'walk' || pose === 'run';
  const spin = moving ? frame : 0;
  wheelSide(b, x0 + 5.5, g + 28, p, spin);
  wheelSide(b, x0 + 18.5, g + 28, p, spin + 2);

  if (req.appearance.lanyard) beacon(b, x0 + 13, y0 + 13, req.appearance.lanyard);
  if (req.costume === 'santa') santaHat(b, x0 + 13, y0 + 12);
  if (pose === 'raise_hand') antennaFlag(b, x0 + 17, y0 + 7, p, frame);
  if (m.busy) puff(b, x0 + 22, y0 + 26, frame);
}

/** De frente (dir 'down') ou de costas (dir 'up'). */
function drawFrontBack(b: PixelBuf, req: CharacterFrameRequest, p: CarPal, back: boolean): void {
  const { pose, frame } = req;
  const m = motionOf(pose, frame);
  const f = faceOf(pose, frame);
  const g = m.hop;
  const y0 = m.body + m.hop;
  const x0 = m.dx;
  const B = p.body;

  // Rodas atrás da carroceria (só aparecem embaixo).
  b.rect(x0 + 3, g + 26, 3, 5, p.tire);
  b.rect(x0 + 18, g + 26, 3, 5, p.tire);
  b.set(x0 + 4, g + 27, p.tireLt);
  b.set(x0 + 19, g + 27, p.tireLt);

  // Teto e vidro.
  b.rect(x0 + 7, y0 + 14, 10, 2, B.lt);
  b.rect(x0 + 6, y0 + 16, 12, 4, p.glass);
  b.hline(x0 + 7, x0 + 9, y0 + 16, p.glassHi);
  b.set(x0 + 5, y0 + 17, B.base);
  b.set(x0 + 18, y0 + 17, B.base);
  b.rect(x0 + 5, y0 + 18, 1, 2, B.base);
  b.rect(x0 + 18, y0 + 18, 1, 2, B.base);

  // Carroceria.
  b.rect(x0 + 3, y0 + 20, 18, 7, B.base);
  b.hline(x0 + 4, x0 + 19, y0 + 20, B.lt);
  b.hline(x0 + 3, x0 + 20, y0 + 26, B.dk);
  b.rect(x0 + 2, y0 + 22, 1, 4, B.dk); // retrovisores/paralamas
  b.rect(x0 + 21, y0 + 22, 1, 4, B.dk);

  if (back) {
    // Traseira: lanternas, placa e faixa.
    b.rect(x0 + 4, y0 + 22, 3, 2, '#e0484a');
    b.rect(x0 + 17, y0 + 22, 3, 2, '#e0484a');
    b.rect(x0 + 9, y0 + 23, 6, 2, '#f3e9c6');
    b.hline(x0 + 10, x0 + 13, y0 + 24, '#6b6a72');
    b.vline(x0 + 11, y0 + 14, y0 + 15, p.acc.base);
    b.vline(x0 + 12, y0 + 14, y0 + 15, p.acc.base);
  } else {
    // Frente: dois faróis-olhos e a grade-boca.
    eye(b, x0 + 4, y0 + 21, 5, f.eyes, p, 0);
    eye(b, x0 + 15, y0 + 21, 5, f.eyes, p, 0);
    if (f.mouthOpen) {
      b.rect(x0 + 10, y0 + 23, 4, 3, '#7a2e35');
      b.hline(x0 + 10, x0 + 13, y0 + 23, p.chrome);
    } else {
      b.hline(x0 + 9, x0 + 14, y0 + 24, p.mouth);
      b.set(x0 + 9, y0 + 23, p.mouth);
      b.set(x0 + 14, y0 + 23, p.mouth);
    }
    b.vline(x0 + 11, y0 + 14, y0 + 15, p.acc.base);
    b.vline(x0 + 12, y0 + 14, y0 + 15, p.acc.base);
  }
  // Para-choque.
  b.hline(x0 + 3, x0 + 20, y0 + 27, p.chrome);

  if (req.appearance.lanyard) beacon(b, x0 + 12, y0 + 12, req.appearance.lanyard);
  if (req.costume === 'santa') santaHat(b, x0 + 12, y0 + 11);
  if (pose === 'raise_hand') antennaFlag(b, x0 + 17, y0 + 6, p, frame);
  if (m.busy && back) puff(b, x0 + 19, y0 + 27, frame);
}

export function renderCar(req: CharacterFrameRequest): BufSprite {
  if (req.dir === 'right') {
    const left = renderCar({ ...req, dir: 'left' });
    return { buf: left.buf.flipped(), ax: CHAR_W - left.ax, ay: left.ay };
  }
  const b = new PixelBuf(CHAR_W, CHAR_H);
  const p = paletteOf(req.appearance);
  if (req.dir === 'left') drawSide(b, req, p);
  else drawFrontBack(b, req, p, req.dir === 'up');
  b.outline();
  b.shadow(CHAR_AX, CHAR_AY - 0.5, 10, 2, '#1c2034', 0.22);
  return { buf: b, ax: CHAR_AX, ay: CHAR_AY };
}
