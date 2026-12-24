import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getExternalBrowserUrl, isLineInAppBrowser } from '../src/utils/browserContext.js';

test('recognises LINE in-app browsers without treating ordinary mobile browsers as LINE', () => {
    assert.equal(isLineInAppBrowser('Mozilla/5.0 (Linux; Android 14) Chrome/120.0.0.0 Mobile Safari/537.36 Line/14.21.0'), true);
    assert.equal(isLineInAppBrowser('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0) AppleWebKit/605.1.15 Mobile Line/14.21.0'), true);
    assert.equal(isLineInAppBrowser('Mozilla/5.0 (Linux; Android 14) Chrome/120.0.0.0 Mobile Safari/537.36'), false);
    assert.equal(isLineInAppBrowser('Mozilla/5.0 (iPhone) Safari/604.1'), false);
});

test('external browser link retains the site and existing parameters', () => {
    const url = new URL(getExternalBrowserUrl('https://2026christmas.example.com/?from=friend#recap'));
    assert.equal(url.origin, 'https://2026christmas.example.com');
    assert.equal(url.searchParams.get('openExternalBrowser'), '1');
    assert.equal(url.searchParams.get('from'), 'friend');
    assert.equal(url.hash, '#recap');
});
