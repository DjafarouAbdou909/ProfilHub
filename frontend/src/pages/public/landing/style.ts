import type { CSSProperties } from 'react';

/** Reveal delay for `.lp-rv` elements. */
export const delay = (ms: number) => ({ '--d': `${ms}ms` }) as CSSProperties;

/** Bar height and stagger index for the stats preview. */
export const bar = (height: number, index: number) => ({ '--h': `${height}%`, '--i': index }) as CSSProperties;
