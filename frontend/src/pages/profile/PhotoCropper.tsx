import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type WheelEvent } from 'react';

const STAGE = 300;
const CROP = 272; // diameter of the circular guide drawn by CSS (stage inset 14px)
const OUTPUT = 640;
const MAX_ZOOM = 3;

interface Props {
  file: File;
  onCancel: () => void;
  onConfirm: (file: File) => void;
}

/** Square crop with pan and zoom; exports a 640px image for upload. */
export function PhotoCropper({ file, onCancel, onConfirm }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [image, setImage] = useState<HTMLImageElement | null>(null);
  const [src, setSrc] = useState('');
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const drag = useRef<{ x: number; y: number; ox: number; oy: number } | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => setImage(img);
    img.src = url;
    setSrc(url);
    dialog.current?.showModal();
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const baseScale = image ? Math.max(CROP / image.naturalWidth, CROP / image.naturalHeight) : 1;
  const scale = baseScale * zoom;

  const clamp = useCallback(
    (x: number, y: number, s = scale) => {
      if (!image) return { x: 0, y: 0 };
      const maxX = Math.max(0, (image.naturalWidth * s - CROP) / 2);
      const maxY = Math.max(0, (image.naturalHeight * s - CROP) / 2);
      return { x: Math.min(maxX, Math.max(-maxX, x)), y: Math.min(maxY, Math.max(-maxY, y)) };
    },
    [image, scale],
  );

  const setZoomClamped = (value: number) => {
    const next = Math.min(MAX_ZOOM, Math.max(1, value));
    setZoom(next);
    setOffset((o) => clamp(o.x, o.y, baseScale * next));
  };

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { x: e.clientX, y: e.clientY, ox: offset.x, oy: offset.y };
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!drag.current) return;
    setOffset(clamp(drag.current.ox + e.clientX - drag.current.x, drag.current.oy + e.clientY - drag.current.y));
  };
  const onPointerUp = () => { drag.current = null; };
  const onWheel = (e: WheelEvent<HTMLDivElement>) => setZoomClamped(zoom - e.deltaY * 0.0015);
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const step = e.shiftKey ? 20 : 6;
    const moves: Record<string, [number, number]> = {
      ArrowLeft: [step, 0], ArrowRight: [-step, 0], ArrowUp: [0, step], ArrowDown: [0, -step],
    };
    if (moves[e.key]) {
      e.preventDefault();
      setOffset((o) => clamp(o.x + moves[e.key][0], o.y + moves[e.key][1]));
    } else if (e.key === '+' || e.key === '=') setZoomClamped(zoom + 0.1);
    else if (e.key === '-') setZoomClamped(zoom - 0.1);
  };

  const confirm = () => {
    if (!image) return;
    setBusy(true);
    const size = CROP / scale;
    const sx = (image.naturalWidth * scale / 2 - CROP / 2 - offset.x) / scale;
    const sy = (image.naturalHeight * scale / 2 - CROP / 2 - offset.y) / scale;
    const canvas = document.createElement('canvas');
    canvas.width = OUTPUT;
    canvas.height = OUTPUT;
    const ctx = canvas.getContext('2d')!;
    const type = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
    if (type === 'image/jpeg') {
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, OUTPUT, OUTPUT);
    }
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(image, sx, sy, size, size, 0, 0, OUTPUT, OUTPUT);
    canvas.toBlob((blob) => {
      setBusy(false);
      if (!blob) return;
      const name = file.name.replace(/\.[^.]+$/, '') + (type === 'image/png' ? '.png' : '.jpg');
      onConfirm(new File([blob], name, { type }));
    }, type, 0.9);
  };

  return (
    <dialog ref={dialog} className="pe-crop" aria-labelledby="pe-crop-title" onCancel={(e) => { e.preventDefault(); onCancel(); }}>
      <div className="pe-crop-h">
        <h3 id="pe-crop-title">Recadrer la photo</h3>
        <p>Faites glisser pour cadrer votre visage, puis ajustez le zoom.</p>
      </div>
      <div
        className="pe-crop-stage"
        role="img"
        aria-label="Zone de recadrage. Flèches pour déplacer, plus et moins pour zoomer."
        tabIndex={0}
        style={{ width: STAGE, height: STAGE }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onWheel={onWheel}
        onKeyDown={onKeyDown}
      >
        {image && (
          <img
            src={src}
            alt=""
            draggable={false}
            style={{
              width: image.naturalWidth * scale,
              height: image.naturalHeight * scale,
              transform: `translate(-50%, -50%) translate(${offset.x}px, ${offset.y}px)`,
            }}
          />
        )}
      </div>
      <label className="pe-crop-zoom">
        Zoom
        <input type="range" min={1} max={MAX_ZOOM} step={0.01} value={zoom} onChange={(e) => setZoomClamped(Number(e.target.value))} />
      </label>
      <div className="pe-crop-f">
        <button type="button" className="pe-btn pe-btn-secondary" onClick={onCancel}>Annuler</button>
        <button type="button" className="pe-btn pe-btn-primary" onClick={confirm} disabled={!image || busy}>
          Utiliser cette photo
        </button>
      </div>
    </dialog>
  );
}
