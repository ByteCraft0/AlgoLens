export function manachersAlgorithm(text, observe) {
    if (typeof text !== 'string' || /[^\x20-\x7e]/.test(text)) {
        throw new RangeError('Use printable ASCII characters.');
    }
    const n = text.length;
    if (n === 0) return { start: 0, end: 0, length: 0, substring: '' };

    const tLen = 2 * n + 1;
    const t = new Int32Array(tLen).fill(-1);
    const transformedTokens = new Array(tLen).fill('#');
    for (let i = 0; i < n; i++) {
        t[2 * i + 1] = text.charCodeAt(i);
        transformedTokens[2 * i + 1] = text[i];
    }
    const radius = new Array(tLen).fill(0);

    let center = 0;
    let right = 0;
    let bestLen = 0;
    let bestStart = 0;
    observe?.('transform', { transformedTokens, radius: [...radius], center, right, bestStart, bestEnd: 0, bestLen });

    for (let i = 0; i < tLen; i++) {
        if (i < right) {
            const mirror = 2 * center - i;
            radius[i] = Math.min(right - i, radius[mirror]);
            observe?.('mirror-reuse', {
                transformedTokens,
                radius: [...radius],
                currentCenter: i,
                mirrorCenter: mirror,
                center,
                right,
                reusedRadius: radius[i],
                bestStart,
                bestEnd: bestStart + bestLen,
                bestLen,
            });
        }
        while (i - radius[i] - 1 >= 0 && i + radius[i] + 1 < tLen &&
               t[i - radius[i] - 1] === t[i + radius[i] + 1]) {
            radius[i]++;
            observe?.('expand', {
                transformedTokens,
                radius: [...radius],
                currentCenter: i,
                leftBound: i - radius[i],
                rightBound: i + radius[i],
                center,
                right,
                bestStart,
                bestEnd: bestStart + bestLen,
                bestLen,
            });
        }
        if (i + radius[i] > right) {
            center = i;
            right = i + radius[i];
            observe?.('center-update', {
                transformedTokens,
                radius: [...radius],
                currentCenter: i,
                center,
                right,
                bestStart,
                bestEnd: bestStart + bestLen,
                bestLen,
            });
        }
        if (radius[i] > bestLen) {
            bestLen = radius[i];
            bestStart = (i - radius[i]) >> 1;
            observe?.('best-palindrome', {
                transformedTokens,
                radius: [...radius],
                currentCenter: i,
                center,
                right,
                bestStart,
                bestEnd: bestStart + bestLen,
                bestLen,
                bestSubstring: text.slice(bestStart, bestStart + bestLen),
            });
        }
    }

    return {
        start: bestStart,
        end: bestStart + bestLen,
        length: bestLen,
        substring: text.slice(bestStart, bestStart + bestLen),
    };
}
