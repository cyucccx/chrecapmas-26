import { theme } from '../styles/theme.js';
export function drawSlideBackground(context, width, height, type) {
    if (type === 'intro') {
        context.fillStyle = theme.colors.background;
        context.fillRect(0, 0, width, height);
        return;
    }
    context.fillStyle = theme.colors.background;
    context.fillRect(0, 0, width, height);
    context.fillStyle = '#8e253899';
    for (let x = 0; x < width; x += 64) context.fillRect(x, 0, 32, height);
    for (let y = 0; y < height; y += 64) context.fillRect(0, y, width, 32);
    context.fillStyle = '#d5bd7944';
    for (let x = 46; x < width; x += 96) context.fillRect(x, 0, 2, height);
    for (let y = 46; y < height; y += 96) context.fillRect(0, y, width, 2);
    context.strokeStyle = '#fff6dd15';
    for (let x = -height; x < width; x += 5) {
        context.beginPath(); context.moveTo(x, 0); context.lineTo(x + height, height); context.stroke();
    }
    context.fillStyle = '#071b1688'; context.fillRect(0, 0, width, height);
    context.strokeStyle = '#f5dfae66'; context.setLineDash([4, 4]);
    context.strokeRect(14, 44, width - 28, height - 96); context.setLineDash([]);
}

