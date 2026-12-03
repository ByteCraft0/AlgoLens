import java.util.ArrayList;
import java.util.List;

public class IntersectionSortedArrays {
    public static int[] intersectionSortedArrays(int[] a, int[] b) {
        if (a == null || b == null) return new int[0];
        List<Integer> list = new ArrayList<>();
        int i = 0, j = 0;
        while (i < a.length && j < b.length) {
            if (a[i] < b[j]) {
                i++;
            } else if (a[i] > b[j]) {
                j++;
            } else {
                list.add(a[i]);
                i++;
                j++;
            }
        }
        return list.stream().mapToInt(Integer::intValue).toArray();
    }
}
