#include <utility>
#include <vector>

static void hanoiRec(int n, char from, char to, char aux, std::vector<std::pair<char, char>>& moves) {
    if (n == 0) return;
    hanoiRec(n - 1, from, aux, to, moves);
    moves.push_back({from, to});
    hanoiRec(n - 1, aux, to, from, moves);
}

std::vector<std::pair<char, char>> towerOfHanoi(int disks) {
    std::vector<std::pair<char, char>> moves;
    if (disks < 1 || disks > 20) return moves;
    hanoiRec(disks, 'A', 'C', 'B', moves);
    return moves;
}
