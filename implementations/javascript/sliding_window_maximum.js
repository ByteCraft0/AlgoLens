export function slidingWindowMaximum(values, k, observe) {
    if (!Array.isArray(values)) throw new TypeError('Expected an array.');
    for (const value of values) {
        if (!(Number.isInteger(value) && value >= -2147483648 && value <= 2147483647)) throw new RangeError('Use integers in the supported range.');
    }
    if (!Number.isSafeInteger(k) || k < 1 || k > values.length) throw new RangeError('Invalid k.');
    // Circular queue of candidate indices. Each index enters and leaves at most once.
    const queue = new Array(k);
    let head = 0;
    let size = 0;
    const output = [];
    for (let right = 0; right < values.length; right++) {
        observe?.('enter', Math.max(0, right + 1 - k), right + 1, {});
        if (size && queue[head] <= right - k) {
            head = (head + 1) % k;
            size--;
            observe?.('queue expiration', Math.max(0, right + 1 - k), right + 1, {});
        }
        while (size && values[queue[(head + size - 1) % k]] < values[right]) {
            size--;
            observe?.('dominated candidate', Math.max(0, right + 1 - k), right + 1, { size });
        }
        queue[(head + size) % k] = right;
        size++;
        observe?.('queue insertion', Math.max(0, right + 1 - k), right + 1, { indices: Array.from({ length: size }, (_, offset) => queue[(head + offset) % k]) });
        if (right + 1 >= k) {
            output.push(size ? values[queue[head]] : null);
            observe?.('emit', Math.max(0, right + 1 - k), right + 1, { output: [...output] });
        }
    }
    return output;
}
