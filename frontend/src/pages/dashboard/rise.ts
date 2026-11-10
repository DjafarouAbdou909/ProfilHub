import type { CSSProperties } from 'react';

/** Stagger index for the `.dh-rise` entrance animation. */
export const rise = (index: number) => ({ '--i': index }) as CSSProperties;
