import { theme, canvasFont } from '../styles/theme.js';
import { loadPhotoImage } from './loadPhoto.js';
import { drawSlideBackground } from './drawRecapBackground.js';

function clamp(value, min, max) {
    return Math.min(Math.max(value, min), max);
}



function wrapText(context, text, maxWidth) {
    return String(text || '').trim().split('\n').flatMap((paragraph) => {
        const lines = [];
        let line = '';
        for (const character of paragraph) {
            if (line && context.measureText(line + character).width > maxWidth) { lines.push(line); line = character; }
            else line += character;
        }
        if (line) lines.push(line);
        return lines;
    });
}

function drawCenteredText(context, text, options) {
    const {
        x,
        y,
        maxWidth,
        size,
        weight = 850,
        color = theme.colors.text,
        lineHeight = size * 1.08,
        maxLines = 4,
    } = options;

    context.font = canvasFont(size, weight);
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.fillStyle = color;

    const lines = wrapText(context, text, maxWidth).slice(0, maxLines);
    const totalHeight = (lines.length - 1) * lineHeight;

    lines.forEach((line, index) => {
        context.fillText(line, x, y - totalHeight / 2 + index * lineHeight);
    });
}

function drawStageLines(context, width, currentIndex, total) {
    const top = 16;
    const left = 14;
    const right = 64;
    const gap = 6;
    const height = 3;
    const lineWidth = (width - left - right - gap * (total - 1)) / total;

    for (let index = 0; index < total; index += 1) {
        const x = left + index * (lineWidth + gap);

        context.fillStyle = 'rgba(255, 255, 255, 0.24)';
        context.beginPath();
        context.roundRect(x, top, lineWidth, height, height / 2);
        context.fill();

        if (index <= currentIndex) {
            context.fillStyle = theme.colors.text;
            context.beginPath();
            context.roundRect(x, top, lineWidth, height, height / 2);
            context.fill();
        }
    }
}

function drawImageContain(context, image, x, y, width, height) {
    const scale = Math.min(width / image.width, height / image.height);
    const imageWidth = image.width * scale;
    const imageHeight = image.height * scale;
    context.drawImage(image, x + (width - imageWidth) / 2, y + (height - imageHeight) / 2, imageWidth, imageHeight);
}

async function drawCurrentSlide(context, width, height, slide) {
    const type = slide?.type || 'default';
    const centerX = width / 2;
    const maxTextWidth = Math.min(width - 44, 720);

    drawSlideBackground(context, width, height, type);

    if (type === 'intro' && slide.photos?.length) {
        const results = await Promise.allSettled(slide.photos.map(loadPhotoImage));
        const images = results.filter((result) => result.status === 'fulfilled').map((result) => result.value);
        if (images.length) {
            const gap = clamp(width * .025, 10, 24);
            const availableWidth = width * 1.16 - gap * 2;
            const columnWidths = [1.05, 1.45, .9].map((weight) => availableWidth * weight / 3.4);
            let columnX = -width * .08;
            for (let column = 0; column < 3; column += 1) {
                const columnWidth = columnWidths[column];
                let y = -height * .15;
                let row = 0;
                while (y < height) {
                    const photoWidth = columnWidth * [1, .84, .94, 1, .88, .96][(row + column) % 6];
                    const x = columnX + (row % 2 ? columnWidth - photoWidth : 0);
                    const image = images[(row * 3 + column) % images.length];
                    const photoHeight = photoWidth * image.height / image.width;
                    drawImageContain(context, image, x, y, photoWidth, photoHeight);
                    y += photoHeight + 14;
                    row += 1;
                }
                columnX += columnWidth + gap;
            }
            const shade = context.createLinearGradient(0, 0, 0, height);
            [[0, '#00000055'], [.45, '#00000088'], [.75, '#00000077'], [1, '#00000055']].forEach(([stop, color]) => shade.addColorStop(stop, color));
            context.fillStyle = shade; context.fillRect(0, 0, width, height);
        }
    }

    drawCenteredText(context, slide.title || 'Your Meetup Recap', {
        x: centerX,
        y: height * 0.42,
        maxWidth: maxTextWidth,
        size: clamp(width * 0.08, 34, 64),
        weight: 900,
        lineHeight: clamp(width * 0.08, 34, 64) * 1.22,
        maxLines: 3,
    });

    drawCenteredText(context, slide.description || '', {
        x: centerX,
        y: height * 0.56,
        maxWidth: Math.min(maxTextWidth, 580),
        size: clamp(width * 0.038, 15, 20),
        weight: 650,
        color: theme.colors.text,
        maxLines: 4,
    });
}

export async function downloadSlideAsPng(slide, currentIndex, totalSlides, fileName) {
    const visibleCollage = document.querySelector('[data-photo-collage-canvas]');
    if (slide.type !== 'intro') {
        if (!visibleCollage || visibleCollage.dataset.ready !== 'true') throw new Error('照片牆尚未載入完成，請稍後再儲存。');
        const link = document.createElement('a');
        link.download = fileName;
        link.href = visibleCollage.toDataURL('image/png');
        link.click();
        return;
    }
    const stage = document.querySelector('.recap-shell');
    const { width, height } = stage.getBoundingClientRect();
    const pixelRatio = Math.min(window.devicePixelRatio || 1, 3);
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(width * pixelRatio);
    canvas.height = Math.round(height * pixelRatio);

    const context = canvas.getContext('2d');
    if (!context) throw new Error('Unable to create image canvas.');

    context.scale(pixelRatio, pixelRatio);
    await drawCurrentSlide(context, width, height, slide);
    drawStageLines(context, width, currentIndex, totalSlides);

    const link = document.createElement('a');
    link.download = fileName;
    link.href = canvas.toDataURL('image/png');
    link.click();
}

