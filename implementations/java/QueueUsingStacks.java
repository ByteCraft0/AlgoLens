import java.util.ArrayList;
import java.util.List;

public class QueueUsingStacks {
    public static int[] queueUsingStacks(int[] opKinds, int[] opValues) {
        if (opKinds == null || opValues == null) throw new IllegalArgumentException("Null input");
        List<Integer> inStack = new ArrayList<>();
        List<Integer> outStack = new ArrayList<>();
        int lastValue = 0, lastOk = 1;

        for (int i = 0; i < opKinds.length; i++) {
            if (opKinds[i] == 15) {
                inStack.add(opValues[i]);
                lastValue = opValues[i];
                lastOk = 1;
            } else if (opKinds[i] == 16 || opKinds[i] == 14) {
                if (inStack.isEmpty() && outStack.isEmpty()) { lastOk = 0; continue; }
                if (outStack.isEmpty()) {
                    while (!inStack.isEmpty()) {
                        outStack.add(inStack.remove(inStack.size() - 1));
                    }
                }
                if (opKinds[i] == 14) {
                    lastValue = outStack.get(outStack.size() - 1);
                } else {
                    lastValue = outStack.remove(outStack.size() - 1);
                }
                lastOk = 1;
            }
        }
        int[] res = new int[2 + outStack.size() + inStack.size()];
        res[0] = lastOk;
        res[1] = lastValue;
        int idx = 2;
        for (int k = outStack.size() - 1; k >= 0; k--) res[idx++] = outStack.get(k);
        for (int v : inStack) res[idx++] = v;
        return res;
    }
}
