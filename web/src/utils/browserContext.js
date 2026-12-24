export function isLineInAppBrowser(userAgent) {
    return /\bLine\/\d/i.test(userAgent || '');
}

// LINE recognises this parameter when opening regular web URLs externally.
export function getExternalBrowserUrl(currentUrl) {
    const url = new URL(currentUrl);
    url.searchParams.set('openExternalBrowser', '1');
    return url.toString();
}
