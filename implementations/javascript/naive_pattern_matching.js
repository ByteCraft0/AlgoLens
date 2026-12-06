export function naivePatternMatching(text, pattern, observe) {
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

    const matches = [];
    for (let s = 0; s <= n - m; s++) {
        let j = 0;
        while (j < m) {
            const equal = text[s + j] === pattern[j];
            observe?.('compare', { alignment: s, textIdx: s + j, patternIdx: j, equal, matchedPrefix: j, matches: [...matches] });
            if (!equal) {
                observe?.('mismatch', { alignment: s, textIdx: s + j, patternIdx: j, mismatchAt: j, matchedPrefix: j, matches: [...matches] });
                break;
            }
            j++;
        }
        if (j === m) {
            matches.push(s);
            observe?.('match', { alignment: s, matchedPrefix: m, matches: [...matches] });
        }
        if (s < n - m) {
            observe?.('shift', { alignment: s + 1, prevAlignment: s, shift: 1, shiftReason: 'advance by 1', matches: [...matches] });
        }
    }
    return matches;
}
