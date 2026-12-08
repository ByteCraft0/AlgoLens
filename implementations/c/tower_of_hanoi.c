static void hanoi_rec(int n, char from, char to, char aux, int *moves_u, int *moves_v, int *idx) {
    if (n == 0) return;
    hanoi_rec(n - 1, from, aux, to, moves_u, moves_v, idx);
    if (moves_u && moves_v) {
        moves_u[*idx] = (int)from;
        moves_v[*idx] = (int)to;
    }
    (*idx)++;
    hanoi_rec(n - 1, aux, to, from, moves_u, moves_v, idx);
}

int tower_of_hanoi(int disks, int *out_from, int *out_to) {
    if (disks < 1 || disks > 20) return -1;
    int count = 0;
    hanoi_rec(disks, 'A', 'C', 'B', out_from, out_to, &count);
    return count;
}
