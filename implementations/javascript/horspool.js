export function horspool(text, pattern, observe) {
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

    const shift = new Int32Array(128).fill(m);
    const shiftDisplay = { '*': m };
    for (let i = 0; i + 1 < m; i++) {
        shift[pattern.charCodeAt(i)] = m - 1 - i;
        shiftDisplay[pattern[i]] = m - 1 - i;
    }
    observe?.('shift-table', { shiftTable: shiftDisplay, matches: [] });

    const matches = [];
    let s = 0;
    while (s <= n - m) {
        let j = m - 1;
        while (j >= 0) {
            const equal = pattern[j] === text[s + j];
            observe?.('compare', { alignment: s, textIdx: s + j, patternIdx: j, equal, shiftTable: shiftDisplay, matches: [...matches] });
            if (!equal) {
                observe?.('mismatch', { alignment: s, textIdx: s + j, patternIdx: j, mismatchAt: j, shiftTable: shiftDisplay, matches: [...matches] });
                break;
            }
            j--;
        }
        if (j < 0) {
            matches.push(s);
            observe?.('match', { alignment: s, matchedPrefix: m, shiftTable: shiftDisplay, matches: [...matches] });
        }
        const anchorChar = text[s + m - 1];
        const step = shift[text.charCodeAt(s + m - 1)];
        if (s + step <= n - m) {
            observe?.('shift', { alignment: s + step, prevAlignment: s, shift: step, selectedShift: step, shiftReason: `Horspool shift['${anchorChar}'] = ${step}`, shiftTable: shiftDisplay, matches: [...matches] });
        }
        s += step;
    }
    return matches;
}
