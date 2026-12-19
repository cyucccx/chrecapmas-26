import { theme, canvasFont } from '../styles/theme.js';
import { drawSlideBackground } from './background.js';
import { wrapCanvasText, drawWrappedText } from './text.js';

const customFontFamily = `'ChristmasIllustrations', ${theme.fontFamily}`;

export function getSummaryLayout(context, width, height, slide, { safeTop = 0, safeBottom = 0 } = {}) {
    const top = Math.max(58, safeTop + 40);
    const signatureHeight = Math.max(48, Math.min(200, width * .36, height * .24) * 667 / 1280);
    const bottom = height - Math.max(54, safeBottom + 28) - signatureHeight - 12;
    const availableHeight = Math.max(1, bottom - top);
    const contentWidth = Math.max(1, Math.min(560, width - 56));
    const compact = Math.min(1, availableHeight / 620);
    context.font = canvasFont(66, 800);
    const titleSize = Math.min(66, 66 * contentWidth / context.measureText('Christmas').width, 66 * Math.max(.6, compact));
    const copySize = Math.min(18, Math.max(14, contentWidth / 22));
    const lines = wrapCanvasText(context, slide.description || '', contentWidth, copySize, 500);
    const kickerSize = 14;
    const starSize = 48 * Math.max(.6, compact);
    const smallGap = 18 * compact;
    const titleGap = 24 * compact;
    const copyGap = 32 * compact;
    const lineHeight = copySize * 1.75;
    const starTop = kickerSize * 1.5 + smallGap;
    const titleTop = starTop + starSize * 1.2 + titleGap;
    const copyTop = titleTop + titleSize * 2.24 + copyGap;
    const customSize = Math.min(36, Math.max(24, contentWidth / 10));
    const customLines = slide.customFontText?.trim()
        ? wrapCanvasText(context, slide.customFontText, contentWidth, customSize, 400, customFontFamily) : [];
    const customTop = copyTop + lines.length * lineHeight + (customLines.length ? 20 * compact : 0);
    const contentHeight = customTop + customLines.length * customSize * 1.4;
    // Scale the complete composition uniformly only when unusually long copy
    // exceeds the frame. Never squeeze an individual line horizontally.
    const fit = Math.min(1, availableHeight / contentHeight);
    return { top: top + (availableHeight - contentHeight * fit) / 2, fit, titleSize, copySize, kickerSize, starSize, starTop, titleTop, copyTop, lineHeight, lines, contentHeight, customSize, customLines, customTop };
}

export function drawSummary(context, width, height, slide, safeArea = {}) {
    drawSlideBackground(context, width, height);
    const plan = getSummaryLayout(context, width, height, slide, safeArea);
    context.save();
    context.translate(width / 2, plan.top);
    context.scale(plan.fit, plan.fit);
    const draw = (lines, top, size, color = theme.colors.text, weight = 650, lineHeight = size * 1.4) =>
        drawWrappedText(context, lines, 0, top, { size, color, weight, lineHeight, align: 'center' });
    draw([`WITH LOVE · ${slide.year}`], 0, plan.kickerSize, theme.colors.accent, 700);
    draw(['✧'], plan.starTop, plan.starSize, theme.colors.accent);
    draw(['Merry', 'Christmas'], plan.titleTop, plan.titleSize, theme.colors.text, 800, plan.titleSize * 1.12);
    draw(plan.lines, plan.copyTop, plan.copySize, theme.colors.muted, 500, plan.lineHeight);
    drawWrappedText(context, plan.customLines, 0, plan.customTop, {
        size: plan.customSize, weight: 400, color: theme.colors.accent,
        align: 'center', lineHeight: plan.customSize * 1.4, family: customFontFamily,
    });
    context.restore();
}
