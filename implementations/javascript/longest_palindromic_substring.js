export function longestPalindromicSubstring(text, observe) {
    if (typeof text !== 'string' || /[^\x20-\x7e]/.test(text)) {
        throw new RangeError('Use printable ASCII characters.');
    }
    const n = text.length;
    if (n === 0) return { start: 0, end: 0, length: 0, substring: '' };

    let bestStart = 0;
    let bestLen = 1;

    function expand(leftIn, rightIn, parity) {
        let left = leftIn;
        let right = rightIn;
        observe?.('center-select', {
            centerLeft: leftIn,
            centerRight: rightIn,
            parity,
            left,
            right,
            bestStart,
            bestEnd: bestStart + bestLen,
            bestLen,
        });
        while (left >= 0 && right < n) {
            const equal = text[left] === text[right];
            if (!equal) {
                observe?.('mismatch', {
                    centerLeft: leftIn,
                    centerRight: rightIn,
                    parity,
                    left,
                    right,
                    bestStart,
                    bestEnd: bestStart + bestLen,
                    bestLen,
                });
                break;
            }
            const len = right - left + 1;
            observe?.('expand', {
                centerLeft: leftIn,
                centerRight: rightIn,
                parity,
                left,
                right,
                currentLen: len,
                bestStart,
                bestEnd: bestStart + bestLen,
                bestLen,
            });
            if (len > bestLen) {
                bestLen = len;
                bestStart = left;
                observe?.('best-palindrome', {
                    centerLeft: leftIn,
                    centerRight: rightIn,
                    parity,
                    left,
                    right,
                    bestStart,
                    bestEnd: bestStart + bestLen,
                    bestLen,
                    bestSubstring: text.slice(bestStart, bestStart + bestLen),
                });
            }
            left--;
            right++;
        }
    }

    for (let center = 0; center < n; center++) {
        expand(center, center, 'odd');
        if (center + 1 < n) {
            expand(center, center + 1, 'even');
        }
    }

    return {
        start: bestStart,
        end: bestStart + bestLen,
        length: bestLen,
        substring: text.slice(bestStart, bestStart + bestLen),
    };
}
