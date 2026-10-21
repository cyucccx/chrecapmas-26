import { theme, canvasFont } from '../styles/theme.js';
import { drawSlideBackground } from './drawRecapBackground.js';

export function drawSummary(context, width, height, slide, { safeTop = 0, safeBottom = 0 } = {}) {
    drawSlideBackground(context, width, height);
    const center = width / 2;
    const availableHeight = height - safeTop - safeBottom;
    const y = (fraction) => safeTop + availableHeight * fraction;
    const text = (value, top, size, color = theme.colors.text, weight = 650) => {
        context.font = canvasFont(size, weight);
        context.fillStyle = color;
        context.textAlign = 'center'; context.textBaseline = 'middle';
        context.fillText(value, center, top, width - 48);
    };
    text(`WITH LOVE · ${slide.year}`, y(.28), theme.sizes.kicker, theme.colors.accent, 700);
    text('✧', y(.38), Math.min(64, availableHeight * .08), theme.colors.accent);
    // Explicit words prevent a narrow viewport from breaking Christmas in half.
    const titleSize = Math.min(66, (width - 48) / 5.8, availableHeight * .085);
    text('Merry', y(.49), titleSize, theme.colors.text, 800);
    text('Christmas', y(.49) + titleSize * 1.12, titleSize, theme.colors.text, 800);
    const copySize = Math.min(17, (width - 48) / 19);
    const lines = String(slide.description || '').split('\n');
    lines.forEach((line, index) => text(line, y(.69) + index * copySize * 1.8, copySize, theme.colors.muted, 500));
    text('聖誕快樂，明年見。', y(.85), theme.sizes.caption, theme.colors.accent, 500);
}
