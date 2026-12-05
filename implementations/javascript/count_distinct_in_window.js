export function countDistinctInWindow(values, k, observe) {
    if (!Array.isArray(values)) throw new TypeError('Expected an array.');
    for (const value of values) {
        if (!(Number.isInteger(value) && value >= -2147483648 && value <= 2147483647)) throw new RangeError('Use integers in the supported range.');
    }
    if (!Number.isSafeInteger(k) || k < 1 || k > values.length) throw new RangeError('Invalid k.');
    const counts = new Map();
    const output = [];
    for (let right = 0; right < values.length; right++) {
        observe?.('enter', Math.max(0, right + 1 - k), right + 1, {});
        const entering = values[right];
        counts.set(entering, (counts.get(entering) || 0) + 1);
        observe?.('frequency increment', Math.max(0, right + 1 - k), right + 1, { frequencies: Object.fromEntries(counts) });
        if (right >= k) {
            const leaving = values[right - k];
            const remaining = counts.get(leaving) - 1;
            if (remaining) counts.set(leaving, remaining);
            else {
                counts.delete(leaving);
                observe?.('remove frequency', Math.max(0, right + 1 - k), right + 1, { leaving });
            }
            observe?.('frequency update', Math.max(0, right + 1 - k), right + 1, { frequencies: Object.fromEntries(counts) });
        }
        if (right + 1 >= k) {
            output.push(counts.size);
            observe?.('emit', Math.max(0, right + 1 - k), right + 1, { output: [...output] });
        }
    }
    return output;
}
