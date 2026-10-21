import { theme, canvasFont } from '../styles/theme.js';
import { drawSlideBackground } from './drawRecapBackground.js';
import { fitSingleLine } from './fitSingleLine.js';
import { loadPhotoImage } from './loadPhoto.js';

export async function drawActivityStat(context, width, height, slide, { safeTop = 0, safeBottom = 0, revealOpacity = 1 } = {}) {
    const photos = slide.photos?.length ? slide.photos : slide.photo ? [slide.photo] : [];
    const images = await Promise.all(photos.map(loadPhotoImage));
    const avatar = slide.presentation === 'avatar' && slide.avatar
        ? await loadPhotoImage(slide.avatar).catch(() => null) : null;
    drawSlideBackground(context, width, height);
    const left = Math.max(22, (width - 740) / 2);
    const contentWidth = width - left * 2;
    const top = Math.max(64, safeTop + 48);
    const isCompanion = slide.presentation === 'avatar';
    const clamp = (value) => Math.max(0, Math.min(1, value));
    const contentOpacity = isCompanion ? clamp((revealOpacity - .65) / .35) : revealOpacity;
    const avatarOpacity = clamp(revealOpacity / .18);
    const text = (value, y, size, color = theme.colors.text, opacity = contentOpacity) => {
        context.fillStyle = color;
        context.font = canvasFont(size, 800);
        context.textAlign = 'center'; context.textBaseline = 'middle';
        context.globalAlpha = opacity;
        context.fillText(value, width / 2, y, contentWidth);
        context.globalAlpha = 1;
    };
    text(`OUR LITTLE TRADITIONS · ${slide.year}`, top, 10, theme.colors.accent);
    text(slide.title, top + 30, Math.min(theme.sizes.title, width * .065));
    text(`${slide.label} · 一起 ${slide.count} 次`, top + 66, Math.min(24, width * .06), theme.colors.accent);
    text(`佔今年相聚的 ${slide.share}%`, top + 88, 12, theme.colors.muted);
    const columns = photos.length > 4 ? 3 : Math.min(2, Math.max(photos.length, 1));
    const rows = Math.max(1, Math.ceil(photos.length / columns));
    const gap = Math.max(8, Math.min(14, width * .025));
    const radius = Math.max(14, Math.min(contentWidth * .16, (height - top - safeBottom) * .09));
    const avatarY = top + (isCompanion ? 116 : 100) + radius;
    const gridTop = isCompanion ? avatarY + radius + 20 : top + 110;
    const gridBottom = height - Math.max(106, safeBottom + 82);
    const cellWidth = (contentWidth - (columns - 1) * gap) / columns;
    const cellHeight = (gridBottom - gridTop - (rows - 1) * gap) / rows;
    if (isCompanion) {
        const travel = clamp((revealOpacity - .25) / .4);
        const eased = travel * travel * (3 - 2 * travel);
        const centerY = height / 2 + (avatarY - height / 2) * eased;
        const animatedRadius = radius * (1.5 - .5 * eased);
        context.save();
        context.globalAlpha = avatarOpacity;
        context.beginPath(); context.arc(width / 2, centerY, animatedRadius, 0, Math.PI * 2);
        context.clip(); context.fillStyle = theme.colors.surface;
        context.fillRect(width / 2 - animatedRadius, centerY - animatedRadius, animatedRadius * 2, animatedRadius * 2);
        if (avatar) {
            const fit = Math.max(animatedRadius * 2 / avatar.width, animatedRadius * 2 / avatar.height);
            context.drawImage(avatar, width / 2 - avatar.width * fit / 2, centerY - avatar.height * fit / 2, avatar.width * fit, avatar.height * fit);
        } else text(Array.from(slide.label).slice(0, 2).join(''), centerY, animatedRadius * .6, theme.colors.accent, avatarOpacity);
        context.restore();
    } else if (!images.length) text(slide.label, (gridTop + gridBottom) / 2, theme.sizes.metric, theme.colors.accent);
    images.forEach((image, index) => {
        const x = left + index % columns * (cellWidth + gap);
        const y = gridTop + Math.floor(index / columns) * (cellHeight + gap);
        const dateHeight = isCompanion ? 34 : 16;
        const scale = Math.min(cellWidth / image.width, Math.max(1, cellHeight - dateHeight) / image.height);
        const w = image.width * scale;
        const h = image.height * scale;
        const photoY = y + (cellHeight - dateHeight - h) / 2;
        context.globalAlpha = isCompanion ? contentOpacity : 1;
        context.drawImage(image, x + (cellWidth - w) / 2, photoY, w, h);
        context.globalAlpha = contentOpacity;
        context.font = canvasFont(theme.sizes.caption, 600); context.fillStyle = theme.colors.muted;
        if (isCompanion) {
            const caption = fitSingleLine(context, photos[index].description || photos[index].type || '', cellWidth, { fontSize: 10, weight: 600 });
            context.fillText(caption.text, x + cellWidth / 2, photoY + h + 12);
        }
        context.font = canvasFont(theme.sizes.caption, 600);
        context.fillText(photos[index].date || '', x + cellWidth / 2, isCompanion ? photoY + h + 27 : y + cellHeight - 7, cellWidth);
        context.globalAlpha = 1;
    });
    if (slide.ranking?.total > 0) text(`全體前 ${slide.ranking.topPercent}% · ${slide.rankingLabel}`, gridBottom + 51, 11);
    context.globalAlpha = 1;
}
