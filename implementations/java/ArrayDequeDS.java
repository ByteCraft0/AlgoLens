public class ArrayDequeDS {
    public static int[] arrayDeque(int capacity, int[] opKinds, int[] opValues) {
        if (capacity <= 0 || capacity > 1000000) throw new IllegalArgumentException("Invalid deque capacity");
        if (opKinds == null || opValues == null) throw new IllegalArgumentException("Null input");
        int[] buf = new int[capacity];
        int front = 0, rear = 0, size = 0;
        int lastValue = 0, lastOk = 1;

        for (int i = 0; i < opKinds.length; i++) {
            int k = opKinds[i];
            if (k == 17 || k == 18) {
                if (size >= capacity) { lastOk = 0; continue; }
                if (size == 0) { front = 0; rear = 0; }
                else if (k == 17) { front = (front - 1 + capacity) % capacity; }
                else { rear = (rear + 1) % capacity; }
                buf[k == 17 ? front : rear] = opValues[i];
                size++;
                lastValue = opValues[i];
                lastOk = 1;
            } else if (k == 19 || k == 20) {
                if (size == 0) { lastOk = 0; continue; }
                boolean isFront = (k == 19);
                lastValue = buf[isFront ? front : rear];
                size--;
                if (size == 0) { front = 0; rear = 0; }
                else if (isFront) { front = (front + 1) % capacity; }
                else { rear = (rear - 1 + capacity) % capacity; }
                lastOk = 1;
            } else if (k == 21 || k == 22) {
                if (size == 0) { lastOk = 0; continue; }
                lastValue = buf[k == 21 ? front : rear];
                lastOk = 1;
            }
        }
        int[] res = new int[2 + size];
        res[0] = lastOk;
        res[1] = lastValue;
        for (int k = 0; k < size; k++) res[2 + k] = buf[(front + k) % capacity];
        return res;
    }
}
