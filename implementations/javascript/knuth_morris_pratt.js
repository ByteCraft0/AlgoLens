export function knuthMorrisPratt(text, pattern, observe) {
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

    const lps = new Array(m).fill(0);
    let len = 0;
    let pi = 1;
    while (pi < m) {
        if (pattern[pi] === pattern[len]) {
            len++;
            lps[pi] = len;
            observe?.('lps-write', { lps: [...lps], lpsIndex: pi, lpsLen: len, matches: [] });
            pi++;
        } else if (len > 0) {
            const prevLen = len;
            len = lps[len - 1];
            observe?.('lps-fallback', { lps: [...lps], lpsIndex: pi, prevLen, lpsLen: len, matches: [] });
        } else {
            lps[pi] = 0;
            observe?.('lps-write', { lps: [...lps], lpsIndex: pi, lpsLen: 0, matches: [] });
            pi++;
        }
    }

    const matches = [];
    let i = 0;
    let j = 0;
    while (i < n) {
        const equal = text[i] === pattern[j];
        observe?.('compare', { alignment: i - j, textIdx: i, patternIdx: j, equal, matchedPrefix: j, lps: [...lps], matches: [...matches] });
        if (equal) {
            i++;
            j++;
            if (j === m) {
                const start = i - j;
                matches.push(start);
                observe?.('match', { alignment: start, matchedPrefix: m, lps: [...lps], matches: [...matches] });
                const prevJ = j;
                j = lps[j - 1];
                if (i < n) {
                    observe?.('prefix-fallback', { alignment: i - j, prevAlignment: start, prevJ, nextJ: j, shift: (i - j) - start, shiftReason: `LPS fallback j: ${prevJ} -> ${j}`, lps: [...lps], matches: [...matches] });
                }
            }
        } else if (j > 0) {
            const prevAlignment = i - j;
            const prevJ = j;
            j = lps[j - 1];
            observe?.('prefix-fallback', { alignment: i - j, prevAlignment, prevJ, nextJ: j, mismatchAt: prevJ, shift: (i - j) - prevAlignment, shiftReason: `LPS fallback j: ${prevJ} -> ${j}`, lps: [...lps], matches: [...matches] });
        } else {
            const prevAlignment = i - j;
            i++;
            if (i < n) {
                observe?.('shift', { alignment: i, prevAlignment, shift: 1, shiftReason: 'j == 0, advance text index', lps: [...lps], matches: [...matches] });
            }
        }
    }
    return matches;
}
