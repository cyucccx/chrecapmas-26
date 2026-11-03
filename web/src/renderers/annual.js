import { theme, canvasFont } from '../styles/theme.js';
import { wrapCanvasText, drawWrappedText } from './text.js';
import { drawSlideBackground } from './background.js';
import { loadPhotoImage } from '../utils/loadPhoto.js';

export function validateAnnualRecap(slide) {
    const complete = slide && ['friend', 'self'].every((key) => typeof slide[key] === 'string' && slide[key].trim())
        && ['year', 'count', 'daysInYear'].every((key) => Number.isFinite(slide[key]))
        && slide.daysInYear > 0 && slide.count >= 0 && slide.count <= slide.daysInYear;
    if (!complete) throw new Error('回顧資料版本尚未更新，請重新整理頁面以載入完整統計。');
}

export function getCollageLayout(width, height, count, { safeTop = 0 } = {}) {
    const contentWidth = Math.min(width - 44, 690);
    const scale = Math.max(.5, Math.min(1, height / 850));
    const headerTop = Math.max(58, safeTop + 42);
    const columns = Math.max(1, Math.min(count, 3));
    const gap = 12 * scale;
    const cellWidth = (contentWidth - gap * (columns - 1)) / columns;
    return { contentWidth, scale, headerTop, columns, gap, left: (width - contentWidth) / 2, cellWidth };
}

function planAnnualRecap(context, width, viewportHeight, slide, safeArea = {}, density = 1) {
    const base = getCollageLayout(width, viewportHeight, (slide.highlights || slide.photos || []).length, safeArea);
    const { contentWidth, scale, headerTop, left, cellWidth } = base;
    const textScale = Math.max(.82, Math.sqrt(density));
    const sizes = { label: 16 * textScale, note: 14 * textScale, name: 18 * textScale, detail: 20 * textScale, wish: 18 * textScale, title: 15 * textScale, date: 12 * textScale };
    const radius = Math.min(contentWidth * .15, 42 * scale) * density;
    const avatarY = headerTop + Math.max(20, 28 * density) + radius;
    const namesTop = avatarY + radius + 14 * density;
    const nameLines = [slide.friend, slide.self].map((name) => wrapCanvasText(context, name, contentWidth * .42, sizes.name, 700));
    let y = namesTop + Math.max(...nameLines.map((lines) => lines.length)) * 26 * textScale + 22 * density;
    const dayPercent = (slide.count / slide.daysInYear * 100).toFixed(1);
    const rank = slide.meetingRank;
    const topPercent = rank?.total > 0 && rank.topPercent >= 1 && rank.topPercent <= 100 ? rank.topPercent : null;
    const metricData = [
        [String(slide.count), 'Days together'],
        [topPercent ? `Top ${topPercent}%` : '排名待更新', 'Meeting frequency rank'],
        [slide.activity || '下次再一起創造回憶', 'What we did most together', `${slide.activityCount || 0} 次`],
        [slide.companion || '-', 'Our most frequent companion', `${slide.companionCount || 0} 次`],
    ];
    const metrics = metricData.map(([value, label, count], index) => {
        const detail = index >= 2;
        const hasCompanionAvatar = index === 3 && Boolean(slide.companion);
        context.font = canvasFont(16 * scale, 650);
        const countWidth = count ? context.measureText(count).width : 0;
        const valueRight = left + contentWidth - 4 - countWidth - 10;
        const labelWidth = contentWidth * (hasCompanionAvatar ? .43 : detail ? .52 : .56);
        const valueWidth = detail ? Math.max(40, valueRight - (left + labelWidth + 12) - (hasCompanionAvatar ? 56 * density + 8 : 0)) : contentWidth * .38;
        const labelLines = wrapCanvasText(context, label, labelWidth, sizes.label, 650);
        const valueSize = detail ? sizes.detail : index === 1 && !topPercent ? sizes.label : 34 * scale;
        const valueLines = wrapCanvasText(context, value, valueWidth, valueSize, detail ? 750 : 850);
        const countLines = count ? wrapCanvasText(context, count, countWidth + 1, 16 * scale, 650) : [];
        const note = index === 0 ? `${dayPercent}% of ${slide.daysInYear} days` : '';
        const noteLines = note ? wrapCanvasText(context, note, labelWidth, sizes.note, 500) : [];
        const labelHeight = labelLines.length * 23 * textScale + noteLines.length * 21 * textScale;
        const rowHeight = Math.max(labelHeight, valueLines.length * valueSize * 1.2, countLines.length * 22, hasCompanionAvatar ? 56 * density : 0) + 20 * density;
        const result = { y, rowHeight, labelLines, valueLines, valueSize, countLines, detail, valueRight, noteLines, labelHeight, hasCompanionAvatar };
        y += rowHeight;
        return result;
    });
    const wishLines = wrapCanvasText(context, slide.christmasWish || '聖誕快樂，謝謝今年有你。', contentWidth, sizes.wish, 500);
    const wishTop = y + 28 * density;
    const headingTop = wishTop + wishLines.length * 27 * textScale + 30 * density;
    const photoTop = headingTop + 46 * density;
    const photoHeight = cellWidth * 4 / 3 * density;
    const highlights = (slide.highlights?.length ? slide.highlights : (slide.photos || []).map((photo) => ({ photo, title: '一起的回憶' }))).slice(0, 3);
    const cards = highlights.map((highlight) => ({
        highlight,
        titleLines: wrapCanvasText(context, highlight.title, cellWidth, sizes.title, 750),
        dateLines: wrapCanvasText(context, highlight.photo?.date || highlight.date || '待續', cellWidth, sizes.date, 650),
    }));
    const titleTop = photoTop + photoHeight + 12 * density;
    const dateTop = titleTop + Math.max(0, ...cards.map((card) => card.titleLines.length)) * 22 * textScale + 10 * density;
    const contentBottom = cards.length ? dateTop + Math.max(...cards.map((card) => card.dateLines.length)) * 18 * textScale : wishTop + wishLines.length * 27 * textScale;
    return { ...base, radius, avatarY, namesTop, nameLines, metrics, wishLines, wishTop, headingTop, photoTop, photoHeight, cards, titleTop, dateTop, sizes, textScale, density, contentBottom,
        height: Math.max(viewportHeight, contentBottom + Math.max(74, (safeArea.safeBottom || 0) + 54)), left };

}

export function getAnnualLayout(context, width, height, slide, safeArea = {}) {
    let plan;
    for (let density = 1; density >= .40; density -= .04) {
        plan = planAnnualRecap(context, width, height, slide, safeArea, density);
        if (plan.height <= height) break;
    }
    const bottom = height - Math.max(58, (safeArea.safeBottom || 0) + 30);
    const fit = Math.min(1, Math.max(1, bottom - plan.headerTop) / Math.max(1, plan.contentBottom - plan.headerTop));
    return { ...plan, height, fit };
}

export async function drawPhotoCollageSlide(context, width, height, slide, safeArea = {}) {
    validateAnnualRecap(slide);
    const plan = getAnnualLayout(context, width, height, slide, safeArea);
    const { contentWidth, left, scale, headerTop, radius, avatarY, cellWidth, gap, sizes, textScale, density } = plan;
    const [images, avatars, companionAvatar] = await Promise.all([
        Promise.all(plan.cards.map(({ highlight }) => highlight.photo ? loadPhotoImage(highlight.photo) : null)),
        Promise.all([slide.adminPhoto, slide.selfPhoto].map((photo) => photo ? loadPhotoImage(photo).catch(() => null) : null)),
        slide.companionPhoto ? loadPhotoImage(slide.companionPhoto).catch(() => null) : null,
    ]);
    drawSlideBackground(context, width, height);
    context.save();
    context.translate(width * (1 - plan.fit) / 2, headerTop * (1 - plan.fit));
    context.scale(plan.fit, plan.fit);
    const draw = (lines, x, y, size, color = theme.colors.text, align = 'center', weight = 650, lineHeight = size * 1.45) =>
        drawWrappedText(context, lines, x, y, { size, color, align, weight, lineHeight });
    draw([`chRECAPmas ${slide.year}`], width / 2, headerTop - 5, 14, theme.colors.accent);
    [slide.friend, slide.self].forEach((name, index) => {
        const x = width / 2 + (index ? 1 : -1) * contentWidth * .24;
        context.beginPath(); context.arc(x, avatarY, radius, 0, Math.PI * 2);
        context.fillStyle = index ? theme.colors.surface : theme.colors.text; context.fill();
        context.strokeStyle = theme.colors.accent; context.lineWidth = 1.5; context.stroke();
        if (avatars[index]) {
            const avatar = avatars[index];
            const fit = Math.max(radius * 2 / avatar.width, radius * 2 / avatar.height);
            context.save(); context.beginPath(); context.arc(x, avatarY, radius, 0, Math.PI * 2); context.clip();
            context.drawImage(avatar, x - avatar.width * fit / 2, avatarY - avatar.height * fit / 2, avatar.width * fit, avatar.height * fit);
            context.restore();
        } else draw([name.slice(0, 2)], x, avatarY - 16, 26, index ? theme.colors.text : theme.colors.ink);
        draw(plan.nameLines[index], x, plan.namesTop, sizes.name, theme.colors.text, 'center', 700, 26 * textScale);
    });
    draw(['×'], width / 2, avatarY - 16, 26);
    plan.metrics.forEach((row) => {
        const middle = row.y + row.rowHeight / 2;
        draw(row.labelLines, left + 4, middle - row.labelHeight / 2, sizes.label, theme.colors.text, 'left', 650, 23 * textScale);
        if (row.noteLines.length) draw(row.noteLines, left + 4, middle - row.labelHeight / 2 + row.labelLines.length * 23 * textScale, sizes.note, theme.colors.muted, 'left', 500, 21 * textScale);
        draw(row.valueLines, row.detail ? row.valueRight : left + contentWidth - 4, middle - row.valueLines.length * row.valueSize * 1.2 / 2, row.valueSize, theme.colors.accent, 'right', row.detail ? 750 : 850, row.valueSize * 1.2);
        if (row.hasCompanionAvatar) {
            const smallRadius = 28 * density;
            context.font = canvasFont(row.valueSize, 750);
            const nameWidth = Math.max(...row.valueLines.map((line) => context.measureText(line).width));
            const x = row.valueRight - nameWidth - 8 - smallRadius;
            context.save();
            context.beginPath(); context.arc(x, middle, smallRadius, 0, Math.PI * 2); context.clip();
            context.fillStyle = theme.colors.surface;
            context.fillRect(x - smallRadius, middle - smallRadius, smallRadius * 2, smallRadius * 2);
            if (companionAvatar) {
                const fit = Math.max(smallRadius * 2 / companionAvatar.width, smallRadius * 2 / companionAvatar.height);
                context.drawImage(companionAvatar, x - companionAvatar.width * fit / 2, middle - companionAvatar.height * fit / 2, companionAvatar.width * fit, companionAvatar.height * fit);
            } else draw([Array.from(slide.companion).slice(0, 2).join('')], x, middle - 9 * textScale, sizes.note, theme.colors.text);
            context.restore();
        }
        if (row.detail) draw(row.countLines, left + contentWidth - 4, middle - row.countLines.length * 22 / 2, 16 * scale, theme.colors.muted, 'right', 650, 22);
        context.strokeStyle = '#e8ca9133'; context.lineWidth = 1;
        context.beginPath(); context.moveTo(left, row.y + row.rowHeight); context.lineTo(left + contentWidth, row.y + row.rowHeight); context.stroke();
    });
    draw(plan.wishLines, width / 2, plan.wishTop, sizes.wish, theme.colors.text, 'center', 500, 27 * textScale);
    if (plan.cards.length) draw([`Our ${slide.year} Highlights`], width / 2, plan.headingTop, sizes.wish, theme.colors.accent);
    plan.cards.forEach((card, index) => {
        const columnX = left + index * (cellWidth + gap);
        const centerX = columnX + cellWidth / 2;
        const image = images[index];
        if (image) {
            const fit = Math.min(cellWidth / image.width, plan.photoHeight / image.height);
            const w = image.width * fit, h = image.height * fit;
            context.drawImage(image, centerX - w / 2, plan.photoTop + (plan.photoHeight - h) / 2, w, h);
        } else {
            // Reserve the same visual frame as a photo, with a compact invitation
            // rather than repeating a paragraph at the top of each empty column.
            const inset = Math.max(4, cellWidth * .04);
            const x = columnX + inset, y = plan.photoTop;
            const w = cellWidth - inset * 2, h = plan.photoHeight;
            context.save();
            context.fillStyle = '#fff0d60a';
            context.fillRect(x, y, w, h);
            context.strokeStyle = '#edcc8d66';
            context.lineWidth = 1;
            context.setLineDash([4, 5]);
            context.strokeRect(x + .5, y + .5, w - 1, h - 1);
            context.setLineDash([]);
            const invitation = card.highlight.placeholder !== false;
            const heading = invitation ? '留給下一次' : '回憶待補';
            const copy = invitation ? 'next time!' : card.highlight.caption || '照片還在路上';
            const size = Math.min(sizes.note, w / 6.5, h / 7);
            const lines = wrapCanvasText(context, copy, w * .8, size * .85, 500);
            const lineHeight = size * 1.45;
            const blockHeight = size * 1.6 + lines.length * lineHeight;
            const textTop = y + (h - blockHeight) / 2 + size;
            draw(['＋'], centerX, textTop - size * 2, size * 1.6, theme.colors.accent, 'center', 500);
            draw([heading], centerX, textTop, size, theme.colors.accent, 'center', 700);
            draw(lines, centerX, textTop + size * 1.8, size * .85, theme.colors.muted, 'center', 500, lineHeight);
            context.restore();
        }
        draw(card.titleLines, centerX, plan.titleTop, sizes.title, theme.colors.text, 'center', 750, 22 * textScale);
        draw(card.dateLines, centerX, plan.dateTop, sizes.date, theme.colors.muted, 'center', 650, 18 * textScale);
    });
    context.restore();
}

drawPhotoCollageSlide.getContentHeight = (context, width, height, slide, safeArea) =>
    getAnnualLayout(context, width, height, slide, safeArea).height;
