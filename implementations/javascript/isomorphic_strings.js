export function isomorphicStrings(first, second, observe) {
    if (typeof first !== 'string' || /[^\x20-\x7e]/.test(first) ||
        typeof second !== 'string' || /[^\x20-\x7e]/.test(second)) {
        throw new RangeError('Use printable ASCII characters.');
    }
    const equalLength = first.length === second.length;
    observe?.('length-check', { first, second, equalLength });
    if (!equalLength) return false;

    const forward = {};
    const reverse = {};
    for (let i = 0; i < first.length; i++) {
        const a = first[i];
        const b = second[i];
        if (forward[a] === undefined && reverse[b] === undefined) {
            forward[a] = b;
            reverse[b] = a;
            observe?.('map-assign', { first, second, index: i, charA: a, charB: b, forward: { ...forward }, reverse: { ...reverse } });
        } else if (forward[a] !== b || reverse[b] !== a) {
            observe?.('map-conflict', {
                first,
                second,
                index: i,
                charA: a,
                charB: b,
                expectedForward: forward[a] ?? null,
                expectedReverse: reverse[b] ?? null,
                forward: { ...forward },
                reverse: { ...reverse },
            });
            return false;
        } else {
            observe?.('map-verify', { first, second, index: i, charA: a, charB: b, forward: { ...forward }, reverse: { ...reverse } });
        }
    }
    return true;
}
