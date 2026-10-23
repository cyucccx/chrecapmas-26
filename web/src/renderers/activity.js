import { theme, canvasFont } from '../styles/theme.js';
import { drawSlideBackground } from './background.js';
import { loadPhotoImage } from '../utils/loadPhoto.js';

function statLayout(width, viewportHeight, slide, { safeTop = 0, safeBottom = 0 } = {}) {
    const isCompanion = slide.presentation === 'avatar';
    const left = Math.max(22, (width - 740) / 2);
    const contentWidth = width - left * 2;
    const density = Math.min(1, Math.max(.4, (viewportHeight - safeTop - safeBottom) / 700));
    const top = Math.max(viewportHeight < 650 ? 48 : 64, safeTop + 32);
    const radius = Math.max(14, Math.min(contentWidth * .16, (viewportHeight - top - safeBottom) * .09)) * density;
    const avatarY = top + (isCompanion ? 154 : 100) * density + radius;
    const gridTop = isCompanion ? avatarY + radius + 20 * density : top + 148 * density;
    const height = viewportHeight;
    const gridBottom = height - Math.max(44, safeBottom + 24);
    return { isCompanion, left, contentWidth, top, radius, avatarY, gridTop, gridBottom, height, density };

}

export async function drawActivityStat(context, width, height, slide, { safeTop = 0, safeBottom = 0, revealOpacity = 1, viewportHeight = height, carouselFrame = { previous: 0, current: 0, progress: 1 } } = {}) {
    const photos = slide.photos?.length ? slide.photos : slide.photo ? [slide.photo] : [];
    const frame = carouselFrame;
    const indices = [...new Set([frame.previous, frame.current])].filter((index) => index < photos.length);
    const images = new Map(await Promise.all(indices.map(async (index) => [index, await loadPhotoImage(photos[index])])));
    const avatar = slide.presentation === 'avatar' && slide.avatar
        ? await loadPhotoImage(slide.avatar).catch(() => null) : null;
    drawSlideBackground(context, width, height);
    const { left, contentWidth, top, isCompanion, radius, avatarY, gridTop, gridBottom, density } = statLayout(width, viewportHeight, slide, { safeTop, safeBottom });
    const clamp = (value) => Math.max(0, Math.min(1, value));
    const contentOpacity = isCompanion ? clamp((revealOpacity - .65) / .35) : revealOpacity;
    const avatarOpacity = clamp(revealOpacity / .18);
    const text = (value, y, size, color = theme.colors.text, opacity = contentOpacity) => {
        context.fillStyle = color;
        context.font = canvasFont(size * Math.max(.82, Math.sqrt(density)), 800);
        context.textAlign = 'center'; context.textBaseline = 'middle';
        context.globalAlpha = opacity;
        context.fillText(value, width / 2, y + 10 * (1 - opacity), contentWidth);
        context.globalAlpha = 1;
    };
    text(`chRECAPmas ${slide.year}`, top, 14, theme.colors.accent);
    text(slide.title, top + 38 * density, Math.min(theme.sizes.title, width * .065));
    text(`${slide.label} · ${slide.count} 次`, top + 84 * density, Math.min(24, width * .06), theme.colors.accent);
    text(`佔我們總見面次數的 ${slide.share}%`, top + 116 * density, 16, theme.colors.muted);
    if (isCompanion) {
        const travel = clamp((revealOpacity - .25) / .4);
        const eased = travel * travel * (3 - 2 * travel);
        const centerY = viewportHeight / 2 + (avatarY - viewportHeight / 2) * eased;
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
    } else if (!images.size) text(slide.label, (gridTop + gridBottom) / 2, theme.sizes.metric, theme.colors.accent);
    const drawPhoto = (index, opacity, shift) => {
        const image = images.get(index);
        if (!image || opacity <= 0) return;
        const availableHeight = gridBottom - gridTop - 30;
        const scale = Math.min(contentWidth / image.width, availableHeight / image.height);
        const w = image.width * scale;
        const h = image.height * scale;
        const photoY = gridTop + (availableHeight - h) / 2;
        const intro = isCompanion ? contentOpacity : revealOpacity;
        context.globalAlpha = opacity * intro;
        context.drawImage(image, left + (contentWidth - w) / 2 + shift, photoY + 18 * (1 - intro), w, h);
        context.font = canvasFont(14, 600); context.fillStyle = theme.colors.muted;
        context.textAlign = 'center'; context.textBaseline = 'top';
        context.fillText(photos[index].date || '', width / 2, photoY + h + 12);
    };
    if (frame.previous === frame.current) drawPhoto(frame.current, 1, 0);
    else {
        const progress = frame.progress * frame.progress * (3 - 2 * frame.progress);
        drawPhoto(frame.previous, 1 - progress, -12 * progress);
        drawPhoto(frame.current, progress, 12 * (1 - progress));
    }
    context.globalAlpha = 1;
}


drawActivityStat.getContentHeight = (context, width, height, slide, safeArea) =>
    statLayout(width, height, slide, safeArea).height;
