export function maximumConsecutiveOnesIii(values, k, observe) {
    if (!Array.isArray(values)) throw new TypeError('Expected an array.');
    for (const value of values) {
        if (!(Number.isInteger(value) && value >= -2147483648 && value <= 2147483647 && (value === 0 || value === 1))) throw new RangeError('Use binary values.');
    }
    if (!Number.isSafeInteger(k) || k < 0) throw new RangeError('Invalid k.');
    let left = 0;
    let bestStart = 0;
    let bestLength = 0;
    let zeros = 0;
    for (let right = 0; right < values.length; right++) {
        observe?.('enter', left, right + 1, {});
        if (values[right] === 0) zeros++;
        observe?.('budget check', left, right + 1, { zeros, budget: k, valid: zeros <= k });
        while (zeros > k) {
            observe?.('contract window', left, right + 1, {});
            if (values[left++] === 0) zeros--;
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
