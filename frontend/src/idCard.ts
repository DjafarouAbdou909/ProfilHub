/**
 * ProfilHub identity card: a CR80 card (85.6 × 54 mm, like a bank card) drawn on a
 * canvas from the user's profile, QR code and signature motif, downloadable as PNG.
 */
import { buildField } from './components/ModuleField';
import type { Me } from './types';

const W = 1012;
const H = 638;
const SCALE = 2; // 2024 × 1276 px: about 600 dpi once printed at card size
const PANEL = 372;

const C = {
  navy: '#0a1428',
  blue: '#1f5bf2',
  blue400: '#5c8dff',
  ink900: '#0b1220',
  ink700: '#364154',
  ink500: '#5b6577',
  ink400: '#818a9b',
  line: '#e3e8f0',
  mint: '#0a7b59',
  mintBg: '#ddf7ee',
};
const DISPLAY = '"Funnel Display", "Segoe UI", system-ui, sans-serif';
const BODY = '"Funnel Sans", system-ui, "Segoe UI", sans-serif';

function loadImage(src: string, crossOrigin = false): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    if (crossOrigin) img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

/** Text cut with an ellipsis so it fits `max` pixels. */
function fit(ctx: CanvasRenderingContext2D, text: string, max: number) {
  if (ctx.measureText(text).width <= max) return text;
  let cut = text;
  while (cut.length > 1 && ctx.measureText(`${cut}…`).width > max) cut = cut.slice(0, -1);
  return `${cut.trimEnd()}…`;
}

/** Largest font size (down to `min`) at which the text fits on one line. */
function fitSize(ctx: CanvasRenderingContext2D, text: string, font: (size: number) => string, size: number, min: number, max: number) {
  for (let s = size; s >= min; s -= 2) {
    ctx.font = font(s);
    if (ctx.measureText(text).width <= max) return s;
  }
  ctx.font = font(min);
  return min;
}

function drawPanel(ctx: CanvasRenderingContext2D, me: Me) {
  ctx.fillStyle = C.navy;
  ctx.fillRect(0, 0, PANEL, H);
  const glow = ctx.createRadialGradient(PANEL, 0, 0, PANEL, 0, 420);
  glow.addColorStop(0, 'rgba(47, 107, 255, 0.45)');
  glow.addColorStop(1, 'rgba(47, 107, 255, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, PANEL, H);

  // Signature motif, generated from the username, denser towards the bottom.
  const cols = Math.ceil(PANEL / 12);
  const rows = Math.ceil(H / 12);
  const { cells } = buildField(me.username, cols, rows, 'down', 0.55, false);
  for (const c of cells) {
    ctx.globalAlpha = 0.06 + 0.4 * c.level;
    ctx.fillStyle = c.accent ? '#c4d5ff' : C.blue400;
    roundRect(ctx, c.x * 12 + 1.5, c.y * 12 + 1.5, 9, 9, 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Brand
  ctx.fillStyle = C.blue;
  roundRect(ctx, 40, 40, 34, 34, 9);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = `700 19px ${DISPLAY}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('P', 57, 58);
  ctx.textAlign = 'left';
  ctx.font = `700 23px ${DISPLAY}`;
  ctx.fillText('ProfilHub', 86, 58);
}

async function drawQr(ctx: CanvasRenderingContext2D, qrSrc: string) {
  const size = 252;
  const x = (PANEL - size) / 2;
  const y = 150;
  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.35)';
  ctx.shadowBlur = 30;
  ctx.shadowOffsetY = 12;
  ctx.fillStyle = '#fff';
  roundRect(ctx, x, y, size, size, 22);
  ctx.fill();
  ctx.restore();
  const qr = await loadImage(qrSrc);
  if (qr) {
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(qr, x + 10, y + 10, size - 20, size - 20);
    ctx.imageSmoothingEnabled = true;
  }
  ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
  ctx.font = `600 17px ${BODY}`;
  ctx.textAlign = 'center';
  ctx.fillText('Scannez pour voir mon profil', PANEL / 2, y + size + 40);
  ctx.textAlign = 'left';
}

async function drawPhoto(ctx: CanvasRenderingContext2D, me: Me, x: number, y: number, d: number) {
  const url = me.profile.photo_url;
  const photo = url ? await loadImage(url, !url.startsWith('/')) : null;
  ctx.save();
  ctx.beginPath();
  ctx.arc(x + d / 2, y + d / 2, d / 2, 0, Math.PI * 2);
  ctx.clip();
  if (photo) {
    const side = Math.min(photo.naturalWidth, photo.naturalHeight);
    ctx.drawImage(photo, (photo.naturalWidth - side) / 2, (photo.naturalHeight - side) / 2, side, side, x, y, d, d);
  } else {
    const g = ctx.createLinearGradient(x, y, x + d, y + d);
    g.addColorStop(0, '#2f6bff');
    g.addColorStop(1, '#6e4bff');
    ctx.fillStyle = g;
    ctx.fillRect(x, y, d, d);
    ctx.fillStyle = '#fff';
    ctx.font = `600 ${Math.round(d * 0.36)}px ${DISPLAY}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(me.profile.initials, x + d / 2, y + d / 2 + 2);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
  }
  ctx.restore();
  return Boolean(photo);
}

function drawDetails(ctx: CanvasRenderingContext2D, me: Me) {
  const p = me.profile;
  const left = PANEL + 52;
  const max = W - left - 48;
  ctx.textBaseline = 'alphabetic';

  const name = p.display_name;
  fitSize(ctx, name, (s) => `700 ${s}px ${DISPLAY}`, 46, 30, max);
  ctx.fillStyle = C.ink900;
  ctx.fillText(fit(ctx, name, max), left, 236);

  let y = 236;
  if (p.poste) {
    y += 38;
    ctx.font = `500 22px ${BODY}`;
    ctx.fillStyle = C.ink700;
    ctx.fillText(fit(ctx, p.poste, max), left, y);
  }
  // The school when there is one, the city otherwise.
  const place = p.ecole.trim() || p.localisation.trim();
  if (place) {
    y += 32;
    ctx.fillStyle = C.blue;
    ctx.beginPath();
    ctx.arc(left + 5, y - 6, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = `${p.ecole.trim() ? 600 : 500} 18px ${BODY}`;
    ctx.fillStyle = p.ecole.trim() ? C.ink700 : C.ink500;
    ctx.fillText(fit(ctx, place, max - 18), left + 18, y);
  }

  y = Math.max(y + 34, 336);
  ctx.fillStyle = C.line;
  ctx.fillRect(left, y, max, 2);

  const rows: [string, string][] = [];
  if (p.telephone_contact) rows.push(['TÉLÉPHONE', p.telephone_contact]);
  if (p.email_contact) rows.push(['EMAIL', p.email_contact]);
  rows.push(['PROFIL', me.profile_url.replace(/^https?:\/\//, '').replace(/\/$/, '')]);
  y += 44;
  for (const [label, value] of rows.slice(0, 3)) {
    ctx.font = `700 13px ${BODY}`;
    ctx.fillStyle = C.ink400;
    ctx.fillText(label, left, y);
    ctx.font = `600 20px ${BODY}`;
    ctx.fillStyle = label === 'PROFIL' ? C.blue : C.ink900;
    ctx.fillText(fit(ctx, value, max - 120), left + 120, y + 1);
    y += 40;
  }

  // Footer: verification status
  ctx.font = `700 14px ${BODY}`;
  const text = 'Profil vérifié';
  const w = ctx.measureText(text).width + 44;
  const bx = W - 48 - w;
  const by = H - 62;
  ctx.fillStyle = C.mintBg;
  roundRect(ctx, bx, by, w, 32, 16);
  ctx.fill();
  ctx.strokeStyle = C.mint;
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(bx + 14, by + 16);
  ctx.lineTo(bx + 19, by + 21);
  ctx.lineTo(bx + 27, by + 11);
  ctx.stroke();
  ctx.fillStyle = C.mint;
  ctx.fillText(text, bx + 34, by + 21);
}

/** Draw the card. Cross-origin photos that cannot be exported fall back to initials. */
export async function renderIdCard(me: Me, qrSrc = me.urls.qr_image): Promise<HTMLCanvasElement> {
  await Promise.all([
    document.fonts.load(`700 46px ${DISPLAY}`),
    document.fonts.load(`600 20px ${BODY}`),
  ]).catch(() => undefined);

  const draw = async (withPhoto: boolean) => {
    const canvas = document.createElement('canvas');
    canvas.width = W * SCALE;
    canvas.height = H * SCALE;
    const ctx = canvas.getContext('2d')!;
    ctx.scale(SCALE, SCALE);
    ctx.save();
    roundRect(ctx, 0, 0, W, H, 34);
    ctx.clip();
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, W, H);
    drawPanel(ctx, me);
    await drawQr(ctx, qrSrc);
    await drawPhoto(ctx, withPhoto ? me : { ...me, profile: { ...me.profile, photo_url: null } }, PANEL + 52, 52, 108);
    drawDetails(ctx, me);
    ctx.restore();
    return canvas;
  };

  const canvas = await draw(true);
  try {
    canvas.toDataURL(); // throws if a cross-origin photo tainted the canvas
    return canvas;
  } catch {
    return draw(false);
  }
}

export async function downloadIdCard(me: Me, qrSrc?: string, suffix = '') {
  const canvas = await renderIdCard(me, qrSrc);
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
  if (!blob) throw new Error('Image indisponible.');
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = `carte-profilhub-${me.username}${suffix}.png`;
  link.click();
  URL.revokeObjectURL(link.href);
}
