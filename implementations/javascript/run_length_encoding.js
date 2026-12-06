export function runLengthEncoding(text, observe) {
    if (typeof text !== 'string' || /[^\x20-\x7e]/.test(text)) {
        throw new RangeError('Use printable ASCII characters.');
    }
    const n = text.length;
    const runs = [];
    let i = 0;
    while (i < n) {
        const ch = text[i];
        let runLen = 1;
        observe?.('run-start', { text, runStart: i, runEnd: i + 1, ch, runLen, runs: runs.map(r => ({ ...r })) });
        while (i + runLen < n && text[i + runLen] === ch) {
            runLen++;
            observe?.('run-extend', { text, runStart: i, runEnd: i + runLen, ch, runLen, runs: runs.map(r => ({ ...r })) });
        }
        runs.push({ char: ch, count: runLen });
        observe?.('output-write', { text, runStart: i, runEnd: i + runLen, ch, runLen, runs: runs.map(r => ({ ...r })) });
        i += runLen;
    }
    return runs;
}
