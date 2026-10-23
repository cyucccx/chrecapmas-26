// Balance rows to fill the available frame; the final row never leaves empty cells.
export function getMosaicRows(count, width, height) {
    if (count <= 0 || width <= 0 || height <= 0) return [];
    const rows = Math.max(1, Math.min(count, Math.round(Math.sqrt(count * height * .75 / width))));
    const base = Math.floor(count / rows);
    const remainder = count % rows;
    let start = 0;
    return Array.from({ length: rows }, (_, index) => {
        const length = base + (index < remainder ? 1 : 0);
        const row = { start, length };
        start += length;
        return row;
    });
}
