export function rabinKarp(text, pattern, observe) {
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

    const base = 256;
    const mod = 101;
    let highPow = 1;
    for (let i = 0; i + 1 < m; i++) {
        highPow = (highPow * base) % mod;
    }

    let patternHash = 0;
    let windowHash = 0;
    for (let i = 0; i < m; i++) {
        patternHash = (patternHash * base + pattern.charCodeAt(i)) % mod;
        windowHash = (windowHash * base + text.charCodeAt(i)) % mod;
    }
    observe?.('hash-init', { alignment: 0, patternHash, windowHash, mod, base, hashMatch: windowHash === patternHash, matches: [] });

    const matches = [];
    for (let s = 0; s <= n - m; s++) {
        if (windowHash === patternHash) {
            observe?.('hash-match', { alignment: s, patternHash, windowHash, hashMatch: true, matches: [...matches] });
            let j = 0;
            while (j < m) {
                const equal = text[s + j] === pattern[j];
                observe?.('verify-compare', { alignment: s, textIdx: s + j, patternIdx: j, equal, matchedPrefix: j, patternHash, windowHash, hashMatch: true, matches: [...matches] });
                if (!equal) {
                    observe?.('collision-reject', { alignment: s, textIdx: s + j, patternIdx: j, mismatchAt: j, patternHash, windowHash, hashMatch: true, matches: [...matches] });
                    break;
                }
                j++;
            }
            if (j === m) {
                matches.push(s);
                observe?.('match', { alignment: s, matchedPrefix: m, patternHash, windowHash, hashMatch: true, matches: [...matches] });
            }
        }
        if (s < n - m) {
            const outgoingChar = text[s];
            const incomingChar = text[s + m];
            const outgoing = (text.charCodeAt(s) * highPow) % mod;
            windowHash = (windowHash - outgoing + mod) % mod;
            windowHash = (windowHash * base + text.charCodeAt(s + m)) % mod;
            observe?.('hash-roll', {
                alignment: s + 1,
                prevAlignment: s,
                shift: 1,
                outgoingChar,
                incomingChar,
                patternHash,
                windowHash,
                hashMatch: windowHash === patternHash,
                matches: [...matches],
            });
        }
    }
    return matches;
}
