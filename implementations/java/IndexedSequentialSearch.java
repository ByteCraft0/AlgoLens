public class IndexedSequentialSearch {
    public static int blockSearch(int[] arr, int target, int blockSize) {
        if (arr == null || arr.length == 0) return -1;
        int n = arr.length;
        int bSize = blockSize >= 1 ? blockSize : Math.max(1, (int) Math.sqrt(n));
        int numBlocks = (n + bSize - 1) / bSize;
        int[] starts = new int[numBlocks];
        int[] ends = new int[numBlocks];
        int[] maxVals = new int[numBlocks];

        for (int b = 0; b < numBlocks; b++) {
            starts[b] = b * bSize;
            ends[b] = Math.min(starts[b] + bSize - 1, n - 1);
            maxVals[b] = arr[ends[b]];
        }

        int targetBlock = -1;
        for (int b = 0; b < numBlocks; b++) {
            if (target <= maxVals[b]) {
                targetBlock = b;
                break;
            }
        }
        if (targetBlock == -1) return -1;

        for (int i = starts[targetBlock]; i <= ends[targetBlock]; i++) {
            if (arr[i] == target) return i;
            if (arr[i] > target) return -1;
        }
        return -1;
    }

    public static int blockSearch(int[] arr, int target) {
        return blockSearch(arr, target, 0);
    }
}
