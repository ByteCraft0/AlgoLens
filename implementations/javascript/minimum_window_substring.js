export function minimumWindowSubstring(source, pattern, observe) {
    if (typeof source !== 'string' || /[^\x20-\x7e]/.test(source) || typeof pattern !== 'string' || /[^\x20-\x7e]/.test(pattern)) {
        throw new RangeError('Use printable ASCII characters.');
    }
    if (!pattern.length) return { start: 0, end: 0, length: 0, substring: '' };
    const deficit = new Int32Array(128);
    for (const char of pattern) deficit[char.charCodeAt(0)]++;
    let missing = pattern.length;
    let left = 0;
    let best = null;
    for (let right = 0; right < source.length; right++) {
        observe?.('enter', left, right + 1, {});
        if (deficit[source.charCodeAt(right)]-- > 0) missing--;
        observe?.('pattern entry', left, right + 1, { missing });
        while (missing === 0) {
            observe?.('contract window', left, right + 1, {});
            const length = right - left + 1;
            if (!best || length < best.length) {
                best = { start: left, end: right + 1, length };
                observe?.('best window', left, right + 1, { best });
            }
            if (++deficit[source.charCodeAt(left++)] > 0) missing++;
            observe?.('pattern removal', left, right + 1, { missing });
        }
    }
    return best && { ...best, substring: source.slice(best.start, best.end) };
}
