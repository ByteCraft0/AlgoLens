export function maximumAverageSubarray(values, k, observe) {
    if (!Array.isArray(values)) throw new TypeError('Expected an array.');
    for (const value of values) {
        if (!(Number.isInteger(value) && value >= -2147483648 && value <= 2147483647)) throw new RangeError('Use integers in the supported range.');
    }
    if (!Number.isSafeInteger(k) || k < 1 || k > values.length) throw new RangeError('Invalid k.');
    if (k > 4194303) throw new RangeError('Window sum exceeds the supported exact-integer domain.');
    let sum = 0;
    for (let index = 0; index < k; index++) {
        sum += values[index];
        observe?.('initial sum', 0, index + 1, { sum });
    }
    let best = sum;
    let start = 0;
    for (let right = k; right < values.length; right++) {
        observe?.('enter', Math.max(0, right + 1 - k), right + 1, {});
        sum += values[right] - values[right - k];
        observe?.('sum update', Math.max(0, right + 1 - k), right + 1, { sum });
        if (sum > best) {
            best = sum;
            start = right - k + 1;
            observe?.('best window', Math.max(0, right + 1 - k), right + 1, { best, start });
        }
    }
    return { start, end: start + k, average: best / k };
}
