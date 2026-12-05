export function longestRepeatingCharacterReplacement(source, k, observe) {
    if (typeof source !== 'string' || /[^\x20-\x7e]/.test(source)) {
        throw new RangeError('Use printable ASCII characters.');
    }
    if (!Number.isSafeInteger(k) || k < 0) throw new RangeError('Invalid k.');
    let left = 0;
    let bestStart = 0;
    let bestLength = 0;
    const counts = new Map();
    for (let right = 0; right < source.length; right++) {
        observe?.('enter', left, right + 1, {});
        const entering = source[right];
        counts.set(entering, (counts.get(entering) || 0) + 1);
        observe?.('frequency increment', left, right + 1, { frequencies: Object.fromEntries(counts) });
        while (right - left + 1 - Math.max(...counts.values()) > k) {
            observe?.('contract window', left, right + 1, {});
            const leaving = source[left++];
            const remaining = counts.get(leaving) - 1;
            if (remaining) counts.set(leaving, remaining);
            else {
                counts.delete(leaving);
                observe?.('remove frequency', left, right + 1, { leaving });
            }
            observe?.('frequency update', left, right + 1, { frequencies: Object.fromEntries(counts) });
        }
        const length = right - left + 1;
        observe?.('budget check', left, right + 1, { replacements: length - Math.max(...counts.values()), budget: k, valid: true });
        if (length > bestLength) {
            bestStart = left;
            bestLength = length;
            observe?.('best window', left, right + 1, { bestStart, bestLength });
        }
    }
    const end = bestStart + bestLength;
    return { start: bestStart, end, length: bestLength, substring: source.slice(bestStart, end) };
}
