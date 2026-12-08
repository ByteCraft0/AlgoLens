import java.util.*;

public class HuffmanCoding {
    public static long weightedPathLength(int[] freqs) {
        if (freqs.length == 0) return 0;
        if (freqs.length == 1) return freqs[0];
        PriorityQueue<Long> pq = new PriorityQueue<>();
        for (int f : freqs) pq.add((long) f);
        long total = 0;
        while (pq.size() > 1) {
            long merged = pq.poll() + pq.poll();
            total += merged;
            pq.add(merged);
        }
        return total;
    }
}
