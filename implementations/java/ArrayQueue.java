public class ArrayQueue {
    public static int[] arrayQueue(int capacity, int[] opKinds, int[] opValues) {
        if (capacity <= 0 || capacity > 1000000) throw new IllegalArgumentException("Invalid queue capacity");
        if (opKinds == null || opValues == null) throw new IllegalArgumentException("Null input");
        int[] buf = new int[capacity];
        int front = 0, rear = 0, size = 0;
        int lastValue = 0, lastOk = 1;

        for (int i = 0; i < opKinds.length; i++) {
            if (opKinds[i] == 15) {
                if (rear >= capacity) { lastOk = 0; continue; }
                buf[rear++] = opValues[i];
                size++;
                lastValue = opValues[i];
                lastOk = 1;
            } else if (opKinds[i] == 16) {
                if (size == 0) { lastOk = 0; continue; }
                lastValue = buf[front++];
                size--;
                if (size == 0) { front = 0; rear = 0; }
                lastOk = 1;
            } else if (opKinds[i] == 14) {
                if (size == 0) { lastOk = 0; continue; }
                lastValue = buf[front];
                lastOk = 1;
            }
        }
        int[] res = new int[2 + size];
        res[0] = lastOk;
        res[1] = lastValue;
        for (int k = 0; k < size; k++) res[2 + k] = buf[front + k];
        return res;
    }
}
