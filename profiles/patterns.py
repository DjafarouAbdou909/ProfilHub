"""Server-side twin of frontend/src/components/ModuleField.tsx.

Same seed, same pattern: a field of QR-code modules thickening towards one side,
signed with a QR finder eye, unique to each username.
"""
from django.utils.html import format_html, format_html_join

CELL = 10
MODULE = 8
MASK = 0xFFFFFFFF


def _hash(text):
    h = 2166136261
    for char in text:
        h = ((h ^ ord(char)) * 16777619) & MASK
    return h


def _mulberry32(seed):
    state = seed & MASK

    def random():
        nonlocal state
        state = (state + 0x6D2B79F5) & MASK
        t = ((state ^ (state >> 15)) * (1 | state)) & MASK
        t = ((t + (((t ^ (t >> 7)) * (61 | t)) & MASK)) & MASK) ^ t
        return ((t ^ (t >> 14)) & MASK) / 4294967296

    return random


def module_field_svg(seed, cols=72, rows=18, density=0.7):
    """Inline SVG of the motif, dense on the right, for a dark background."""
    random = _mulberry32(_hash(seed))
    ex, ey = cols - 10, min(2, max(1, round((rows - 7) / 2)))
    cells = []
    for y in range(rows):
        for x in range(cols):
            if ex - 1 <= x <= ex + 7 and ey - 1 <= y <= ey + 7:
                continue
            along = x / (cols - 1)
            if random() >= density * (0.08 + 0.92 * along ** 1.8):
                continue
            level = random() * along
            accent = random() < 0.06
            blink = random() < 0.04
            cells.append((
                x * CELL + 1, y * CELL + 1, '#c4d5ff' if accent else '#5c8dff', f'{0.1 + 0.62 * level:.3f}',
                format_html(' class="pp-blink" style="animation-delay:{}s"', ((x * 7 + y * 13) % 40) / 10) if blink else '',
            ))
    rects = format_html_join(
        '', '<rect x="{}" y="{}" width="8" height="8" rx="1.8" fill="{}" opacity="{}"{}/>', cells,
    )
    eye = format_html(
        '<g opacity="0.9" fill="none" stroke="#8fb0ff"><rect x="{}" y="{}" width="60" height="60" rx="9" stroke-width="8.5"/>'
        '<rect x="{}" y="{}" width="28" height="28" rx="5" fill="#8fb0ff" stroke="none"/></g>',
        ex * CELL + 5, ey * CELL + 5, (ex + 2) * CELL + 1, (ey + 2) * CELL + 1,
    )
    return format_html(
        '<svg class="pp-hero-art" viewBox="0 0 {w} {h}" width="{w}" height="{h}" aria-hidden="true" focusable="false">{}{}</svg>',
        rects, eye, w=cols * CELL, h=rows * CELL,
    )

