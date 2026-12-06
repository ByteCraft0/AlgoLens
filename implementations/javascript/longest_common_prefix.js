export function longestCommonPrefix(strings, observe) {
    if (!Array.isArray(strings)) {
        throw new RangeError('Expected an array of strings.');
    }
    for (const item of strings) {
        if (typeof item !== 'string' || /[^\x20-\x7e]/.test(item)) {
            throw new RangeError('Use printable ASCII characters.');
        }
    }
    if (strings.length === 0) return '';

    let prefixLen = strings[0].length;
    observe?.('lcp-init', { strings: [...strings], activeStringIndex: 0, prefixLen, candidate: strings[0] });

    for (let i = 1; i < strings.length && prefixLen > 0; i++) {
        const limit = Math.min(prefixLen, strings[i].length);
        let j = 0;
        while (j < limit) {
            const equal = strings[0][j] === strings[i][j];
            observe?.('compare', {
                strings: [...strings],
                activeStringIndex: i,
                charIndex: j,
                equal,
                prefixLen,
                candidate: strings[0].slice(0, prefixLen),
            });
            if (!equal) break;
            j++;
        }
        if (j !== prefixLen) {
            prefixLen = j;
            observe?.('prefix-shrink', {
                strings: [...strings],
                activeStringIndex: i,
                prefixLen,
                candidate: strings[0].slice(0, prefixLen),
            });
        }
    }
    return strings[0].slice(0, prefixLen);
}
