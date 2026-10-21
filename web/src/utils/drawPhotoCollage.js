import { theme, canvasFont } from '../styles/theme.js';
import { fitSingleLine } from './fitSingleLine.js';
import { drawSlideBackground } from './drawRecapBackground.js';
import { loadPhotoImage } from './loadPhoto.js';

export function validateAnnualRecap(slide) {
    const complete = slide && ['friend', 'self'].every((key) => typeof slide[key] === 'string' && slide[key].trim())
        && ['year', 'count', 'meetingDays', 'daysInYear'].every((key) => Number.isFinite(slide[key]))
        && slide.daysInYear > 0 && slide.count >= 0 && slide.meetingDays >= 0 && slide.meetingDays <= slide.daysInYear;
    if (!complete) throw new Error('回顧資料版本尚未更新，請重新整理頁面以載入完整統計。');
}

export function getCollageLayout(width, height, count, { safeTop = 0, safeBottom = 0 } = {}) {
    const contentWidth = Math.min(width - 44, 690);
    const scale = Math.max(.5, Math.min(1, height / 850));
    const headerTop = Math.max(58, safeTop + 42);
    const columns = Math.max(1, Math.min(count, 3));
    const rows = count ? 1 : 0;
    const gap = 12 * scale;
    const bottomSpace = Math.max(60, safeBottom + 34);
    const cellWidth = (contentWidth - gap * (columns - 1)) / columns;
    const cellHeight = Math.max(24, Math.min(height * .40, cellWidth * 1.5 + 80 * scale));
    const top = height - bottomSpace - cellHeight - 44 * scale;
    return {
        contentWidth, scale, headerTop, top, columns, rows, gap,
        left: (width - contentWidth) / 2,
        cellWidth, cellHeight: cellHeight + 40 * scale,
        footerY: height - Math.max(32, safeBottom + 14),
    };
}

export async function drawPhotoCollageSlide(context, width, height, slide, safeArea = {}) {
    validateAnnualRecap(slide);
    const photos = (slide.highlights?.length ? slide.highlights.map((item) => item.photo) : slide.photos || []).slice(0, 3);
    const [images, avatars] = await Promise.all([
        Promise.all(photos.map((photo) => photo ? loadPhotoImage(photo) : null)),
        Promise.all([slide.adminPhoto, slide.selfPhoto].map((photo) => photo ? loadPhotoImage(photo).catch(() => null) : null)),
    ]);
    drawSlideBackground(context, width, height);
    const { contentWidth, left, scale, headerTop, top, gap, cellWidth, cellHeight } = getCollageLayout(width, height, photos.length, safeArea);
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    const text = (value, x, y, size = 12, color = theme.colors.muted, maxWidth = contentWidth, weight = 650, align = 'center') => {
        context.fillStyle = color;
        context.font = canvasFont(size * scale, weight);
        context.textAlign = align;
        const fitted = fitSingleLine(context, value, maxWidth, { fontSize: size * scale, weight });
        context.fillText(fitted.text, x, y);
    };
    const at = (offset) => headerTop + offset * (top - headerTop) / 370;
    text(`A YEAR OF US · ${slide.year}`, width / 2, at(0), 11, theme.colors.accent);
    const radius = Math.min(contentWidth * .15, 42 * scale, Math.max(12, at(45) - headerTop - 12 * scale));
    [slide.friend, slide.self].forEach((name, index) => {
        const x = width / 2 + (index ? 1 : -1) * contentWidth * .24;
        context.beginPath(); context.arc(x, at(45), radius, 0, Math.PI * 2);
        context.fillStyle = index ? theme.colors.surface : theme.colors.text; context.fill();
        context.strokeStyle = theme.colors.accent; context.lineWidth = 1.5; context.stroke();
        if (avatars[index]) {
            const avatar = avatars[index];
            const fit = Math.max(radius * 2 / avatar.width, radius * 2 / avatar.height);
            context.save();
            context.beginPath(); context.arc(x, at(45), radius, 0, Math.PI * 2); context.clip();
            context.drawImage(avatar, x - avatar.width * fit / 2, at(45) - avatar.height * fit / 2, avatar.width * fit, avatar.height * fit);
            context.restore();
        } else text(name.slice(0, 2), x, at(45), 26, index ? theme.colors.text : theme.colors.ink, radius * 1.7);
        text(name, x, at(90), 16, theme.colors.text, contentWidth * .42);
    });
    text('×', width / 2, at(45), 26, theme.colors.text);
    const dayPercent = (slide.meetingDays / slide.daysInYear * 100).toFixed(1);
    const totalPercent = slide.globalMeetups && slide.globalMeetups >= slide.count ? (slide.count / slide.globalMeetups * 100).toFixed(1) : null;
    const metrics = [
        [String(slide.count), '相聚次數'],
        [`${dayPercent}%`, '全年日子與你相見'],
        [totalPercent ? `${totalPercent}%` : String(slide.meetingDays), totalPercent ? '佔我全年所有相聚' : '不同的相見日'],
        [slide.activity ? `${slide.activity} · ${slide.activityCount} 次` : '尚無紀錄', '最常一起做的活動'],
        [slide.companion ? `${slide.companion} · ${slide.companionCount} 次` : '尚無同行紀錄', '最常同行的人'],
    ];
    metrics.forEach(([value, label], index) => {
        const rowY = at(120 + index * 33);
        const detail = index >= 3;
        text(label, left + 5 * scale, rowY, 14, theme.colors.text, contentWidth * (detail ? .40 : .58), 650, 'left');
        if (detail) {
            const name = index === 3 ? slide.activity : slide.companion;
            const count = index === 3 ? slide.activityCount : slide.companionCount;
            text(name || '尚無紀錄', left + contentWidth * .75, rowY, 18, theme.colors.accent, contentWidth * .32, 750, 'right');
            text(name ? `${count} 次` : '—', left + contentWidth - 5 * scale, rowY, 16, theme.colors.muted, contentWidth * .22, 650, 'right');
        } else text(value, left + contentWidth - 5 * scale, rowY, 34, theme.colors.accent, contentWidth * .36, 850, 'right');
        context.strokeStyle = '#e8ca9133';
        context.lineWidth = 1;
        context.beginPath(); context.moveTo(left, at(136 + index * 33)); context.lineTo(left + contentWidth, at(136 + index * 33)); context.stroke();
    });
    text(slide.christmasWish || '聖誕快樂，謝謝今年有你。', width / 2, at(301), 16, theme.colors.text, contentWidth, 500);
    text('那些屬於我們的年度之最', width / 2, at(347), 14, theme.colors.accent);
    images.forEach((image, index) => {
        const highlight = slide.highlights?.[index];
        const columnX = left + index * (cellWidth + gap);
        const centerX = columnX + cellWidth / 2;
        const photoHeight = Math.max(1, cellHeight - 120 * scale);
        if (image) {
        const fit = Math.min(cellWidth / image.width, photoHeight / image.height);
        const fittedWidth = image.width * fit;
        const fittedHeight = image.height * fit;
        context.drawImage(image, columnX + (cellWidth - fittedWidth) / 2, top + (photoHeight - fittedHeight) / 2, fittedWidth, fittedHeight);
        } else {
            text(highlight?.caption || '尚未選擇照片', centerX, top + photoHeight / 2, 11, theme.colors.muted, cellWidth);
        }
        const labelWidth = cellWidth - 4;
        const title = fitSingleLine(context, highlight?.title || '一起的回憶', labelWidth, {
            fontSize: Math.max(10, 12 * scale), weight: 750,
        });
        text(title.text, centerX, top + photoHeight + 20 * scale, title.fontSize / scale, theme.colors.text, labelWidth, 750);
        const description = fitSingleLine(context, photos[index]?.description || highlight?.description, labelWidth, {
            fontSize: Math.max(9, 11 * scale), weight: 500,
        });
        text(description.text, centerX, top + photoHeight + 45 * scale, description.fontSize / scale, theme.colors.text, labelWidth, 500);
        const date = fitSingleLine(context, photos[index]?.date || highlight?.date, labelWidth, {
            fontSize: Math.max(9, 10 * scale),
        });
        text(date.text, centerX, top + photoHeight + 70 * scale, date.fontSize / scale, theme.colors.muted, labelWidth);

    });
}
