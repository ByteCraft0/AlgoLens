public class GallopingSearch {
    public static int gallopingSearch(int[] arr, int target, int startHint) {
        if (arr == null || arr.length == 0) return -1;
        int n = arr.length;
        int hint = Math.max(0, Math.min(startHint, n - 1));
        if (arr[hint] == target) return hint;

        int low, high;
        if (arr[hint] < target) {
            int prevOffset = 0, offset = 1;
            while (hint + offset < n && arr[hint + offset] < target) {
                prevOffset = offset;
                offset *= 2;
            }
            low = hint + prevOffset + 1;
            high = Math.min(hint + offset, n - 1);
        } else {
            int prevOffset = 0, offset = 1;
            while (hint - offset >= 0 && arr[hint - offset] > target) {
                prevOffset = offset;
                offset *= 2;
            }
            low = Math.max(hint - offset, 0);
            high = hint - prevOffset - 1;
        }

        while (low <= high) {
            int mid = low + (high - low) / 2;
            if (arr[mid] == target) return mid;
            if (arr[mid] < target) low = mid + 1;
            else high = mid - 1;
        }
        return -1;
    }

    public static int gallopingSearch(int[] arr, int target) {
        return gallopingSearch(arr, target, 0);
    }
}
