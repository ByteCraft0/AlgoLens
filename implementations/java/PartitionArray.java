public class PartitionArray {
    public static int partitionArray(int[] arr, int pivot) {
        if (arr == null) return 0;
        int boundary = 0;
        for (int scan = 0; scan < arr.length; scan++) {
            if (arr[scan] < pivot) {
                if (boundary != scan) {
                    int tmp = arr[boundary];
                    arr[boundary] = arr[scan];
                    arr[scan] = tmp;
                }
                boundary++;
            }
        }
        return boundary;
    }
}
