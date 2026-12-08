def tower_of_hanoi(disks):
    if disks < 1:
        raise ValueError("disks must be >= 1")
    moves = []

    def solve(n, src, dst, aux):
        if n == 0:
            return
        solve(n - 1, src, aux, dst)
        moves.append((src, dst))
        solve(n - 1, aux, dst, src)

    solve(disks, "A", "C", "B")
    return moves
