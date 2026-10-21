import { canvasFont } from '../styles/theme.js';
export function fitSingleLine(context, value, maxWidth, { fontSize = 12, minFontSize = fontSize, weight = 650 } = {}) {
    const source = String(value || '').replace(/\s+/gu, ' ').trim();
    let size = fontSize;
    const font = () => { context.font = canvasFont(size, weight); };
    font();
    while (size > minFontSize && context.measureText(source).width > maxWidth) {
        size = Math.max(minFontSize, size - .5);
        font();
    }
    if (context.measureText(source).width <= maxWidth) return { text: source, fontSize: size };
    if (context.measureText('…').width > maxWidth) return { text: '', fontSize: size };
    const characters = Array.from(source);
    let low = 0;
    let high = characters.length;
    while (low < high) {
        const middle = Math.ceil((low + high) / 2);
        if (context.measureText(characters.slice(0, middle).join('') + '…').width <= maxWidth) low = middle;
        else high = middle - 1;
    }
    return { text: characters.slice(0, low).join('') + '…', fontSize: size };
}
