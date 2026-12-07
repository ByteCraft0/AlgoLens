public class HashDoubleHashing {
    private static final int EMPTY = 0, OCCUPIED = 1, DELETED = 2;

    private static int largestPrimeLt(int n) {
        for (int c = Math.max(1, n - 1); c >= 2; c--) {
            boolean prime = true;
            for (int d = 2; d * d <= c; d++) {
                if (c % d == 0) { prime = false; break; }
            }
            if (prime) return c;
        }
        return 1;
    }

    public static int[] hashDoubleHashing(int capacity, int[] opKinds, int[] opKeys) {
        if (capacity <= 0) throw new IllegalArgumentException("Capacity must be positive");
        int[] keys = new int[capacity];
        int[] status = new int[capacity];
        int primeR = largestPrimeLt(capacity);
        int size = 0, found = 0, lastOk = 1;

        for (int i = 0; i < opKinds.length; i++) {
            int key = opKeys[i];
            int h1 = (int) (((long) key % capacity + capacity) % capacity);
            int h2 = primeR - (int) (((long) key % primeR + primeR) % primeR);
            if (h2 == 0) h2 = 1;

            if (opKinds[i] == 1) {
                int firstTomb = -1;
                boolean done = false, dup = false;
                for (int s = 0; s < capacity; s++) {
                    int idx = (int) ((h1 + (long) s * h2) % capacity);
                    if (status[idx] == EMPTY) {
                        int t = firstTomb != -1 ? firstTomb : idx;
                        keys[t] = key; status[t] = OCCUPIED; size++; done = true; break;
                    }
                    if (status[idx] == OCCUPIED && keys[idx] == key) { dup = true; break; }
                    if (status[idx] == DELETED && firstTomb == -1) firstTomb = idx;
                }
                if (!done && !dup && firstTomb != -1) {
                    keys[firstTomb] = key; status[firstTomb] = OCCUPIED; size++; done = true;
                }
                lastOk = done ? 1 : 0;
            } else if (opKinds[i] == 3) {
                found = 0;
                for (int s = 0; s < capacity; s++) {
                    int idx = (int) ((h1 + (long) s * h2) % capacity);
                    if (status[idx] == EMPTY) break;
                    if (status[idx] == OCCUPIED && keys[idx] == key) { found = 1; break; }
                }
                lastOk = 1;
            } else if (opKinds[i] == 2) {
                int del = 0;
                for (int s = 0; s < capacity; s++) {
                    int idx = (int) ((h1 + (long) s * h2) % capacity);
                    if (status[idx] == EMPTY) break;
                    if (status[idx] == OCCUPIED && keys[idx] == key) {
                        status[idx] = DELETED; size--; del = 1; break;
                    }
                }
                lastOk = del;
            }
        }
        return new int[]{lastOk, found, size};
    }
}
