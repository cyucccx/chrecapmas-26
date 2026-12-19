import { canvasFont, theme } from '../styles/theme.js';

// Keep every word/character; wrap long words only when a column cannot fit them.
export function wrapCanvasText(context, value, width, size = 16, weight = 650, family = theme.fontFamily) {
    context.font = family === theme.fontFamily ? canvasFont(size, weight) : `${weight} ${size}px ${family}`;
    const lines = [];
    for (const paragraph of String(value ?? '').split('\n')) {
        let line = '';
        const tokens = paragraph.match(/[A-Za-z0-9'’\u002d]+|\s+|[^\s]/gu) || [''];
        for (const token of tokens) {
            if (context.measureText(line + token).width <= width) { line += token; continue; }
            if (line.trim()) { lines.push(line.trimEnd()); line = ''; }
            if (!token.trim()) continue;
            for (const character of Array.from(token)) {
                if (line && context.measureText(line + character).width > width) { lines.push(line); line = ''; }
                line += character;
            }
        }
        lines.push(line.trimEnd());
    }
    return lines;
}

export function drawWrappedText(context, lines, x, top, { size = 16, weight = 650, color, align = 'left', lineHeight = size * 1.45, family = theme.fontFamily } = {}) {
    context.font = family === theme.fontFamily ? canvasFont(size, weight) : `${weight} ${size}px ${family}`;
    context.fillStyle = color;
    context.textAlign = align;
    context.textBaseline = 'top';
    lines.forEach((line, index) => context.fillText(line, x, top + index * lineHeight));
    return lines.length * lineHeight;
}
