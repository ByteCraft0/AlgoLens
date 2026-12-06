export function boyerMoore(text, pattern, observe) {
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

    const badChar = new Int32Array(128).fill(-1);
    const badCharDisplay = {};
    for (let i = 0; i < m; i++) {
        badChar[pattern.charCodeAt(i)] = i;
        badCharDisplay[pattern[i]] = i;
    }
    observe?.('bc-table', { badChar: badCharDisplay, matches: [] });

    const bpos = new Array(m + 1).fill(0);
    const shift = new Array(m + 1).fill(0);
    let i = m;
    let j = m + 1;
    bpos[i] = j;
    while (i > 0) {
        while (j <= m && pattern[i - 1] !== pattern[j - 1]) {
            if (shift[j] === 0) shift[j] = j - i;
            j = bpos[j];
        }
        i--;
        j--;
        bpos[i] = j;
    }

    j = bpos[0];
    for (i = 0; i <= m; i++) {
        if (shift[i] === 0) shift[i] = j;
        if (i === j) j = bpos[j];
    }
    observe?.('gs-table', { badChar: badCharDisplay, goodSuffix: [...shift], matches: [] });

    const matches = [];
    let s = 0;
    while (s <= n - m) {
        let k = m - 1;
        while (k >= 0) {
            const equal = pattern[k] === text[s + k];
            observe?.('compare', { alignment: s, textIdx: s + k, patternIdx: k, equal, badChar: badCharDisplay, goodSuffix: [...shift], matches: [...matches] });
            if (!equal) break;
            k--;
        }
        if (k < 0) {
            matches.push(s);
            observe?.('match', { alignment: s, matchedPrefix: m, badChar: badCharDisplay, goodSuffix: [...shift], matches: [...matches] });
            const step = shift[0];
            if (s + step <= n - m) {
                observe?.('shift', { alignment: s + step, prevAlignment: s, shift: step, gsShift: step, bcShift: null, shiftReason: `Match shift goodSuffix[0]=${step}`, badChar: badCharDisplay, goodSuffix: [...shift], matches: [...matches] });
            }
            s += step;
        } else {
            const bcShift = k - badChar[text.charCodeAt(s + k)];
            const gsShift = shift[k + 1];
            const step = Math.max(bcShift, gsShift);
            observe?.('mismatch', { alignment: s, textIdx: s + k, patternIdx: k, mismatchAt: k, bcShift, gsShift, selectedShift: step, badChar: badCharDisplay, goodSuffix: [...shift], matches: [...matches] });
            if (s + step <= n - m) {
                observe?.('shift', { alignment: s + step, prevAlignment: s, shift: step, bcShift, gsShift, shiftReason: `max(BC=${bcShift}, GS=${gsShift}) = ${step}`, badChar: badCharDisplay, goodSuffix: [...shift], matches: [...matches] });
            }
            s += step;
        }
    }
    return matches;
}
