export function stringRotation(first, second, observe) {
    if (typeof first !== 'string' || /[^\x20-\x7e]/.test(first) ||
        typeof second !== 'string' || /[^\x20-\x7e]/.test(second)) {
        throw new RangeError('Use printable ASCII characters.');
    }
    const equalLength = first.length === second.length;
    observe?.('length-check', { first, second, equalLength });
    if (!equalLength) return false;
    const n = first.length;
    if (n === 0) return true;

    const lps = new Array(n).fill(0);
    let len = 0;
    let pi = 1;
    while (pi < n) {
        if (second[pi] === second[len]) {
            len++;
            lps[pi] = len;
            observe?.('lps-write', { first, second, lps: [...lps], lpsIndex: pi });
            pi++;
        } else if (len > 0) {
            len = lps[len - 1];
        } else {
            lps[pi] = 0;
            observe?.('lps-write', { first, second, lps: [...lps], lpsIndex: pi });
            pi++;
        }
    }

    let i = 0;
    let j = 0;
    const total = 2 * n;
    while (i < total) {
        const modIdx = i % n;
        const equal = first[modIdx] === second[j];
        observe?.('compare', { first, second, virtualIdx: i, firstIdx: modIdx, secondIdx: j, equal, lps: [...lps] });
        if (equal) {
            i++;
            j++;
            if (j === n) {
                observe?.('rotation-match', { first, second, rotationOffset: (i - n) % n, isRotation: true, lps: [...lps] });
                return true;
            }
        } else if (j > 0) {
            j = lps[j - 1];
            observe?.('prefix-fallback', { first, second, virtualIdx: i, firstIdx: modIdx, secondIdx: j, lps: [...lps] });
        } else {
            i++;
        }
    }
    return false;
}
