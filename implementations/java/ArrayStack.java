public class ArrayStack {
    public static int[] arrayStack(int capacity, int[] opKinds, int[] opValues) {
        if (capacity <= 0 || capacity > 1000000) throw new IllegalArgumentException("Invalid stack capacity");
        if (opKinds == null || opValues == null) throw new IllegalArgumentException("Null input");
        int[] buf = new int[capacity];
        int size = 0;
        int lastValue = 0;
        int lastOk = 1;
        for (int i = 0; i < opKinds.length; i++) {
            if (opKinds[i] == 12) {
                if (size >= capacity) { lastOk = 0; continue; }
                buf[size++] = opValues[i];
                lastValue = opValues[i];
                lastOk = 1;
            } else if (opKinds[i] == 13) {
                if (size == 0) { lastOk = 0; continue; }
                lastValue = buf[--size];
                lastOk = 1;
            } else if (opKinds[i] == 14) {
                if (size == 0) { lastOk = 0; continue; }
                lastValue = buf[size - 1];
                lastOk = 1;
            }
        }
        int[] res = new int[2 + size];
        res[0] = lastOk;
        res[1] = lastValue;
        System.arraycopy(buf, 0, res, 2, size);
        return res;
    }
}
