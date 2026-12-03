export function intersectionSortedArrays(a, b) {
    const out = [];
    let i = 0;
    let j = 0;
    while (i < a.length && j < b.length) {
        if (a[i] < b[j]) {
            i++;
        } else if (a[i] > b[j]) {
            j++;
        } else {
            out.push(a[i]);
            i++;
            j++;
        }
    }
    return out;
}
