export const theme = {
    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", "Noto Sans TC", sans-serif',
    colors: {
        background: '#14392f', text: '#fff0d6', muted: '#d9c49c', accent: '#edcc8d',
        red: '#8e2538', surface: '#214d3b', ink: '#873e48',
    },
    sizes: { kicker: 10, title: 28, body: 16, caption: 11, metric: 34 },
};

export function canvasFont(size, weight = 650) {
    return `${weight} ${size}px ${theme.fontFamily}`;
}

export function applyTheme(element) {
    element.style.setProperty('--font-ui', theme.fontFamily);
    for (const [name, value] of Object.entries(theme.colors)) element.style.setProperty(`--color-${name}`, value);
    element.style.setProperty('--recap-background', [
        'linear-gradient(#071b1670, #071b1690)',
        'repeating-linear-gradient(55deg, #fff6dd12 0 1px, transparent 1px 4px)',
        'repeating-linear-gradient(0deg, transparent 0 46px, #d5bd7944 46px 48px, transparent 48px 96px)',
        'repeating-linear-gradient(90deg, transparent 0 46px, #d5bd7944 46px 48px, transparent 48px 96px)',
        `repeating-linear-gradient(0deg, ${theme.colors.red}99 0 32px, transparent 32px 64px)`,
        `repeating-linear-gradient(90deg, ${theme.colors.red}99 0 32px, transparent 32px 64px)`,
        theme.colors.background,
    ].join(','));
}
