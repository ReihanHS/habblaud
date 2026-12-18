// Temas de sala (puros): paletas claras e bem distintas. Sementes consecutivas (slots vizinhos)
// recebem temas diferentes; a ordem da lista alterna famílias de cor de propósito.
import type { RoomTheme } from './api';

// Tema "cidade de estrada no deserto": adobe, terracota, turquesa de lanchonete e arenito.
const THEMES: readonly RoomTheme[] = [
  { carpet: '#e2c9a6', carpet2: '#d8bc96', wall: { base: '#f5e6d0', trim: '#b9825a', pattern: 'plain' }, accent: '#2fa3a0', deskVariant: 'wood', chairVariant: 'green' },
  { carpet: '#d9b394', carpet2: '#cfa585', wall: { base: '#f4dcc6', trim: '#b5603f', pattern: 'brick' }, accent: '#d9573b', deskVariant: 'wood', chairVariant: 'red' },
  { carpet: '#bfd6d0', carpet2: '#b0cbc4', wall: { base: '#eef5f1', trim: '#4f9c96', pattern: 'stripes' }, accent: '#e0603f', deskVariant: 'white', chairVariant: 'red' },
  { carpet: '#d8c29c', carpet2: '#ceb48c', wall: { base: '#f3e8d2', trim: '#8a6a4a', pattern: 'wood_panel' }, accent: '#e8a33a', deskVariant: 'dark', chairVariant: 'black' },
  { carpet: '#e6c7b8', carpet2: '#dcb8a7', wall: { base: '#f8ece4', trim: '#c4735a', pattern: 'plain' }, accent: '#3b8fc4', deskVariant: 'white', chairVariant: 'blue' },
  { carpet: '#cfc3a4', carpet2: '#c3b694', wall: { base: '#efe9d8', trim: '#7d8a5a', pattern: 'stripes' }, accent: '#c9713f', deskVariant: 'wood', chairVariant: 'gray' },
  { carpet: '#b8aba0', carpet2: '#ab9d91', wall: { base: '#ece3da', trim: '#6d5a4c', pattern: 'brick' }, accent: '#f2c14e', deskVariant: 'dark', chairVariant: 'black' },
  { carpet: '#e4cfa9', carpet2: '#dac299', wall: { base: '#fbf0dc', trim: '#c89a4a', pattern: 'wood_panel' }, accent: '#2f8f83', deskVariant: 'wood', chairVariant: 'green' },
  { carpet: '#c9d6d8', carpet2: '#bbcacd', wall: { base: '#f0f5f5', trim: '#5f8f98', pattern: 'plain' }, accent: '#e47a4a', deskVariant: 'white', chairVariant: 'blue' },
  { carpet: '#d6b8a0', carpet2: '#caa98f', wall: { base: '#f4e3d4', trim: '#9a5a3e', pattern: 'wood_panel' }, accent: '#4aa3a0', deskVariant: 'dark', chairVariant: 'gray' },
];

export const THEME_COUNT = THEMES.length;

export function roomTheme(seed: number): RoomTheme {
  const n = THEMES.length;
  const t = THEMES[((Math.floor(seed) % n) + n) % n];
  return { ...t, wall: { ...t.wall } };
}
