export function zAlgorithm(text, pattern, observe) {
    if (typeof text !== 'string' || /[^\x20-\x7e]/.test(text) ||
        typeof pattern !== 'string' || /[^\x20-\x7e]/.test(pattern)) {
        throw new RangeError('Use printable ASCII characters.');
    }
    const n = text.length;
    const m = pattern.length;
    if (m === 0) {
        return Array.from({ length: n + 1 }, (_, i) => i);
    }
    if (m > n) return [];

    const total = m + 1 + n;
    const combined = new Int32Array(total);
    const displayTokens = [];
    for (let i = 0; i < m; i++) {
        combined[i] = pattern.charCodeAt(i);
        displayTokens.push(pattern[i]);
    }
    combined[m] = -1;
    displayTokens.push('⟨SEP⟩');
    for (let i = 0; i < n; i++) {
        combined[m + 1 + i] = text.charCodeAt(i);
        displayTokens.push(text[i]);
    }

    const z = new Array(total).fill(0);
    let left = 0;
    let right = 0;
    const matches = [];
    observe?.('z-init', { z: [...z], zIndex: 0, zLeft: left, zRight: right, displayTokens, matches: [] });

    for (let i = 1; i < total; i++) {
        if (i <= right) {
            z[i] = Math.min(right - i + 1, z[i - left]);
            observe?.('z-box-reuse', { z: [...z], zIndex: i, zLeft: left, zRight: right, mirrorIndex: i - left, displayTokens, matches: [...matches] });
        }
        while (i + z[i] < total && combined[z[i]] === combined[i + z[i]]) {
            observe?.('z-compare', { z: [...z], zIndex: i, compareA: z[i], compareB: i + z[i], zLeft: left, zRight: right, displayTokens, matches: [...matches] });
            z[i]++;
        }
        if (i + z[i] - 1 > right) {
            left = i;
            right = i + z[i] - 1;
            observe?.('z-box-update', { z: [...z], zIndex: i, zLeft: left, zRight: right, displayTokens, matches: [...matches] });
        }
        if (i >= m + 1 && z[i] === m) {
            const matchIdx = i - m - 1;
            matches.push(matchIdx);
            observe?.('match', { alignment: matchIdx, matchedPrefix: m, z: [...z], zIndex: i, zLeft: left, zRight: right, displayTokens, matches: [...matches] });
        }
    }
    return matches;
}
