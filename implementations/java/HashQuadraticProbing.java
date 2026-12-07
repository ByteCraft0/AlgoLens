public class HashQuadraticProbing {
    private static final int EMPTY = 0, OCCUPIED = 1, DELETED = 2;

    public static int[] hashQuadraticProbing(int capacity, int[] opKinds, int[] opKeys) {
        if (capacity <= 0) throw new IllegalArgumentException("Capacity must be positive");
        int[] keys = new int[capacity];
        int[] status = new int[capacity];
        int size = 0, found = 0, lastOk = 1;

        for (int i = 0; i < opKinds.length; i++) {
            int key = opKeys[i];
            int h1 = (int) (((long) key % capacity + capacity) % capacity);
            if (opKinds[i] == 1) {
                int firstTomb = -1;
                boolean done = false, dup = false;
                for (int s = 0; s < capacity; s++) {
                    int idx = (int) ((h1 + (long) s * s) % capacity);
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
                    int idx = (int) ((h1 + (long) s * s) % capacity);
                    if (status[idx] == EMPTY) break;
                    if (status[idx] == OCCUPIED && keys[idx] == key) { found = 1; break; }
                }
                lastOk = 1;
            } else if (opKinds[i] == 2) {
                int del = 0;
                for (int s = 0; s < capacity; s++) {
                    int idx = (int) ((h1 + (long) s * s) % capacity);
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
