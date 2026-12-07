import java.util.*;

public class HashSeparateChaining {
    public static int[] hashSeparateChaining(int capacity, int[] opKinds, int[] opKeys) {
        if (capacity <= 0) throw new IllegalArgumentException("Capacity must be positive");
        List<List<Integer>> buckets = new ArrayList<>(capacity);
        for (int i = 0; i < capacity; i++) buckets.add(new ArrayList<>());
        int size = 0, found = 0, lastOk = 1;
        for (int i = 0; i < opKinds.length; i++) {
            int key = opKeys[i];
            int b = (int) (((long) key % capacity + capacity) % capacity);
            List<Integer> chain = buckets.get(b);
            if (opKinds[i] == 1) {
                if (chain.contains(key)) { lastOk = 0; }
                else { chain.add(key); size++; lastOk = 1; }
            } else if (opKinds[i] == 3) {
                found = chain.contains(key) ? 1 : 0;
                lastOk = 1;
            } else if (opKinds[i] == 2) {
                int idx = chain.indexOf(key);
                if (idx == -1) { lastOk = 0; }
                else { chain.remove(idx); size--; lastOk = 1; }
            }
        }
        return new int[]{lastOk, found, size};
    }
}
