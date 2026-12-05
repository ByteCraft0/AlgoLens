export function fruitIntoBaskets(values, observe) {
    if (!Array.isArray(values)) throw new TypeError('Expected an array.');
    for (const value of values) {
        if (!(Number.isInteger(value) && value >= -2147483648 && value <= 2147483647)) throw new RangeError('Use integers in the supported range.');
    }
    let left = 0;
    let bestStart = 0;
    let bestLength = 0;
    const counts = new Map();
    for (let right = 0; right < values.length; right++) {
        observe?.('enter', left, right + 1, {});
        const entering = values[right];
        counts.set(entering, (counts.get(entering) || 0) + 1);
        observe?.('frequency increment', left, right + 1, { frequencies: Object.fromEntries(counts) });
        while (counts.size > 2) {
            observe?.('contract window', left, right + 1, {});
            const leaving = values[left++];
            const remaining = counts.get(leaving) - 1;
            if (remaining) counts.set(leaving, remaining);
            else {
                counts.delete(leaving);
                observe?.('remove frequency', left, right + 1, { leaving });
            }
            observe?.('frequency update', left, right + 1, { frequencies: Object.fromEntries(counts) });
        }
        const length = right - left + 1;
        if (length > bestLength) {
            bestStart = left;
            bestLength = length;
            observe?.('best window', left, right + 1, { bestStart, bestLength });
        }
    }
    const end = bestStart + bestLength;
    return { start: bestStart, end, length: bestLength };
}
