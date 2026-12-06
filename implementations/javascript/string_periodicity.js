export function stringPeriodicity(text, observe) {
    if (typeof text !== 'string' || /[^\x20-\x7e]/.test(text)) {
        throw new RangeError('Use printable ASCII characters.');
    }
    const n = text.length;
    if (n === 0) {
        return { isPeriodic: false, period: 0, repetitions: 0, unit: '' };
    }

    const lps = new Array(n).fill(0);
    let len = 0;
    let i = 1;
    while (i < n) {
        if (text[i] === text[len]) {
            len++;
            lps[i] = len;
            observe?.('lps-write', { text, lps: [...lps], lpsIndex: i, lpsLen: len });
            i++;
        } else if (len > 0) {
            len = lps[len - 1];
        } else {
            lps[i] = 0;
            observe?.('lps-write', { text, lps: [...lps], lpsIndex: i, lpsLen: 0 });
            i++;
        }
    }

    const longestBorder = lps[n - 1];
    const candidate = n - longestBorder;
    const isPeriodic = longestBorder > 0 && n % candidate === 0;
    const result = isPeriodic
        ? { isPeriodic: true, period: candidate, repetitions: n / candidate, unit: text.slice(0, candidate) }
        : { isPeriodic: false, period: n, repetitions: 1, unit: text };

    observe?.('period-check', { text, lps: [...lps], longestBorder, candidate, ...result });
    return result;
}
