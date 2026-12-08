import heapq

def huffman_weighted_path_length(freqs):
    if not freqs:
        return 0
    if len(freqs) == 1:
        return freqs[0]
    pq = list(freqs)
    heapq.heapify(pq)
    total = 0
    while len(pq) > 1:
        a = heapq.heappop(pq)
        b = heapq.heappop(pq)
        merged = a + b
        total += merged
        heapq.heappush(pq, merged)
    return total
