/**
 * ProfilHub's signature motif: a field of QR-code modules that thickens towards one
 * side, signed with a QR "finder eye". It is generated from a seed (a username), so
 * every profile gets its own pattern. profiles/patterns.py renders the same field
 * for the public pages.
 */
import { useMemo } from 'react';

import './module-field.css';

type Direction = 'left' | 'right' | 'up' | 'down';
type Tone = 'dark' | 'light';
interface Cell { x: number; y: number; level: number; accent: boolean; blink: boolean }

const CELL = 10;
const MODULE = 8;

function hash(text: string): number {
  let h = 2166136261;
  for (const char of text) {
    h ^= char.codePointAt(0)!;
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function eyeOrigin(cols: number, rows: number, dir: Direction): [number, number] {
  const midY = Math.max(1, Math.round((rows - 7) / 2));
  const midX = Math.max(1, Math.round((cols - 7) / 2));
  if (dir === 'right') return [cols - 10, Math.min(2, midY)];
  if (dir === 'left') return [3, Math.min(2, midY)];
  if (dir === 'down') return [Math.max(1, cols - 10), rows - 10];
  return [midX, 3];
}

export function buildField(seed: string, cols: number, rows: number, dir: Direction, density: number, eye: boolean) {
  const random = mulberry32(hash(seed));
  const [ex, ey] = eye ? eyeOrigin(cols, rows, dir) : [-99, -99];
  const cells: Cell[] = [];
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      if (x >= ex - 1 && x <= ex + 7 && y >= ey - 1 && y <= ey + 7) continue;
      const along = dir === 'right' ? x / (cols - 1) : dir === 'left' ? 1 - x / (cols - 1)
        : dir === 'down' ? y / (rows - 1) : 1 - y / (rows - 1);
      const p = density * (0.08 + 0.92 * along ** 1.8);
      if (random() >= p) continue;
      const level = random();
      cells.push({ x, y, level: level * along, accent: random() < 0.06, blink: random() < 0.04 });
    }
  }
  return { cells, eye: eye ? { x: ex, y: ey } : null };
}

const COLORS: Record<Tone, { base: string; accent: string; eye: string; min: number; span: number }> = {
  dark: { base: '#5c8dff', accent: '#c4d5ff', eye: '#8fb0ff', min: 0.1, span: 0.62 },
  light: { base: '#1f5bf2', accent: '#0a1428', eye: '#1f5bf2', min: 0.05, span: 0.3 },
};

export function ModuleField({ seed, cols, rows, dir = 'right', tone = 'dark', density = 0.7, eye = true, className = '' }: {
  seed: string; cols: number; rows: number; dir?: Direction; tone?: Tone; density?: number; eye?: boolean; className?: string;
}) {
  const field = useMemo(() => buildField(seed, cols, rows, dir, density, eye), [seed, cols, rows, dir, density, eye]);
  const color = COLORS[tone];
  const inset = (CELL - MODULE) / 2;
  return (
    <svg className={`mf ${className}`} viewBox={`0 0 ${cols * CELL} ${rows * CELL}`} width={cols * CELL} height={rows * CELL}
      aria-hidden="true" focusable="false">
      {field.cells.map((c) => (
        <rect key={`${c.x}-${c.y}`} x={c.x * CELL + inset} y={c.y * CELL + inset} width={MODULE} height={MODULE} rx={1.8}
          fill={c.accent ? color.accent : color.base} opacity={(color.min + color.span * c.level).toFixed(3)}
          className={c.blink ? 'mf-blink' : undefined}
          style={c.blink ? { animationDelay: `${((c.x * 7 + c.y * 13) % 40) / 10}s` } : undefined} />
      ))}
      {field.eye && (
        <g className="mf-eye" fill="none" stroke={color.eye}>
          <rect x={field.eye.x * CELL + 5} y={field.eye.y * CELL + 5} width={60} height={60} rx={9} strokeWidth={8.5} />
          <rect x={(field.eye.x + 2) * CELL + 1} y={(field.eye.y + 2) * CELL + 1} width={28} height={28} rx={5} fill={color.eye} stroke="none" />
        </g>
      )}
    </svg>
  );
}
