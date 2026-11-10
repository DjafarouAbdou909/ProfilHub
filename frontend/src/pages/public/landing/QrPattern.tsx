import { useMemo } from 'react';

/**
 * Decorative QR-like pattern with the three finder squares. It encodes no
 * data; it only illustrates the product.
 */
export function QrPattern({ size }: { size: number }) {
  const path = useMemo(() => {
    let seed = 7;
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const inFinder = (x: number, y: number) =>
      (x < 7 && y < 7) || (x >= size - 7 && y < 7) || (x < 7 && y >= size - 7);
    const isSeparator = (x: number, y: number) =>
      (x === 7 || y === 7 || x === size - 8 || y === size - 8) &&
      (x < 8 || y < 8 || x > size - 9 || y > size - 9);

    let d = '';
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        let on: boolean;
        if (inFinder(x, y)) {
          const fx = x < 7 ? x : x - (size - 7);
          const fy = y < 7 ? y : y - (size - 7);
          on = fx === 0 || fx === 6 || fy === 0 || fy === 6 || (fx > 1 && fx < 5 && fy > 1 && fy < 5);
        } else {
          on = !isSeparator(x, y) && random() > 0.52;
        }
        if (on) d += `M${x} ${y}h1v1h-1z`;
      }
    }
    return d;
  }, [size]);

  return (
    <svg viewBox={`0 0 ${size} ${size}`} shapeRendering="crispEdges" aria-hidden="true">
      <path d={path} fill="currentColor" />
    </svg>
  );
}
