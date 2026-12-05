export function permutationInString(source, pattern, observe) {
    if (typeof source !== 'string' || /[^\x20-\x7e]/.test(source) || typeof pattern !== 'string' || /[^\x20-\x7e]/.test(pattern)) {
        throw new RangeError('Use printable ASCII characters.');
    }
    if (!pattern.length) return { found: true, index: 0 };
    const deficit = new Int32Array(128);
    for (const char of pattern) deficit[char.charCodeAt(0)]++;
    let missing = pattern.length;
    let left = 0;
    for (let right = 0; right < source.length; right++) {
        observe?.('enter', left, right + 1, {});
        if (deficit[source.charCodeAt(right)]-- > 0) missing--;
        observe?.('pattern entry', left, right + 1, { missing });
        if (right - left + 1 === pattern.length) {
            if (missing === 0) {
                observe?.('match', left, right + 1, { index: left });
                return { found: true, index: left };
            }
            if (++deficit[source.charCodeAt(left++)] > 0) missing++;
            observe?.('pattern removal', left, right + 1, { missing });
        }
    }
    return { found: false, index: -1 };
}
