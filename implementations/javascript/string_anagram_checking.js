export function stringAnagramChecking(first, second, observe) {
    if (typeof first !== 'string' || /[^\x20-\x7e]/.test(first) ||
        typeof second !== 'string' || /[^\x20-\x7e]/.test(second)) {
        throw new RangeError('Use printable ASCII characters.');
    }
    const equalLength = first.length === second.length;
    observe?.('length-check', { first, second, equalLength });
    if (!equalLength) return false;

    const counts = Object.create(null);
    for (let i = 0; i < first.length; i++) {
        const a = first[i];
        const b = second[i];
        counts[a] = (counts[a] || 0) + 1;
        counts[b] = (counts[b] || 0) - 1;
        observe?.('freq-update', { first, second, index: i, charA: a, charB: b, counts: { ...counts } });
    }

    const keys = Object.keys(counts);
    let isAnagram = true;
    for (const key of keys) {
        if (counts[key] !== 0) {
            isAnagram = false;
            break;
        }
    }
    observe?.('freq-verify', { first, second, counts: { ...counts }, isAnagram });
    return isAnagram;
}
