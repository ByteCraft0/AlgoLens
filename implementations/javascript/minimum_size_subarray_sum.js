export function minimumSizeSubarraySum(values, target, observe) {
    if (!Array.isArray(values)) throw new TypeError('Expected an array.');
    for (const value of values) {
        if (!(Number.isInteger(value) && value >= -2147483648 && value <= 2147483647 && value > 0)) throw new RangeError('Use positive integers.');
    }
    if (!Number.isSafeInteger(target) || target < 1) throw new RangeError('Invalid target.');
    let left = 0;
    let sum = 0;
    let best = null;
    for (let right = 0; right < values.length; right++) {
        observe?.('enter', left, right + 1, {});
        sum += values[right];
        observe?.('sum update', left, right + 1, { sum });
        while (sum >= target) {
            observe?.('contract window', left, right + 1, {});
            const length = right - left + 1;
            if (!best || length < best.length) {
                best = { start: left, end: right + 1, length };
                observe?.('best window', left, right + 1, { best });
            }
            sum -= values[left++];
            observe?.('contract', left, right + 1, { sum });
        }
    }
    return best;
}
