export function strandSort(arr) {
    let remaining = [...arr];
    let result = [];
    while (remaining.length > 0) {
        const strand = [remaining[0]];
        const nextRem = [];
        for (let i = 1; i < remaining.length; i++) {
            if (remaining[i] >= strand[strand.length - 1]) strand.push(remaining[i]);
            else nextRem.push(remaining[i]);
        }
        remaining = nextRem;
        const merged = [];
        let i = 0, j = 0;
        while (i < result.length && j < strand.length) {
            merged.push(result[i] <= strand[j] ? result[i++] : strand[j++]);
        }
        while (i < result.length) merged.push(result[i++]);
        while (j < strand.length) merged.push(strand[j++]);
        result = merged;
    }
    for (let k = 0; k < arr.length; k++) arr[k] = result[k];
    return arr;
}
