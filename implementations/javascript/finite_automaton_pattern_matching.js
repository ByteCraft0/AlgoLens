export function finiteAutomatonPatternMatching(text, pattern, observe) {
    if (typeof text !== 'string' || /[^\x20-\x7e]/.test(text) ||
        typeof pattern !== 'string' || /[^\x20-\x7e]/.test(pattern)) {
        throw new RangeError('Use printable ASCII characters.');
    }
    const n = text.length;
    const m = pattern.length;
    if (m === 0) {
        return Array.from({ length: n + 1 }, (_, i) => i);
    }
    if (m > n) return [];

    const alphabet = 128;
    const delta = Array.from({ length: m + 1 }, () => new Int32Array(alphabet));
    delta[0][pattern.charCodeAt(0)] = 1;
    let lps = 0;
    for (let state = 1; state <= m; state++) {
        delta[state].set(delta[lps]);
        if (state < m) {
            const nextCode = pattern.charCodeAt(state);
            delta[state][nextCode] = state + 1;
            lps = delta[lps][nextCode];
        }
    }

    const activeChars = [...new Set(pattern.split(''))];
    const compactDfa = delta.map(row => Object.fromEntries(activeChars.map(ch => [ch, row[ch.charCodeAt(0)]])));
    observe?.('dfa-table', { dfaChars: activeChars, dfaTable: compactDfa, currentState: 0, acceptingState: m, matches: [] });

    const matches = [];
    let state = 0;
    for (let i = 0; i < n; i++) {
        const ch = text[i];
        const prevState = state;
        state = delta[state][ch.charCodeAt(0)];
        observe?.('state-transition', {
            textIdx: i,
            incomingChar: ch,
            prevState,
            currentState: state,
            acceptingState: m,
            isAccepting: state === m,
            dfaChars: activeChars,
            dfaTable: compactDfa,
            matches: [...matches],
        });
        if (state === m) {
            const start = i + 1 - m;
            matches.push(start);
            observe?.('match', {
                alignment: start,
                textIdx: i,
                matchedPrefix: m,
                currentState: state,
                acceptingState: m,
                isAccepting: true,
                dfaChars: activeChars,
                dfaTable: compactDfa,
                matches: [...matches],
            });
        }
    }
    return matches;
}
