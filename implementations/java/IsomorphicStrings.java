import java.util.*;

public class IsomorphicStrings {
    public static boolean isomorphicStrings(String first, String second) {
        if (first == null || second == null) throw new IllegalArgumentException("Missing input");
        for (int i = 0; i < first.length(); ++i) {
            char ch = first.charAt(i);
            if (ch < 32 || ch > 126) throw new IllegalArgumentException("Use printable ASCII characters");
        }
        for (int i = 0; i < second.length(); ++i) {
            char ch = second.charAt(i);
            if (ch < 32 || ch > 126) throw new IllegalArgumentException("Use printable ASCII characters");
        }
        if (first.length() != second.length()) return false;
        int[] forward = new int[128];
        int[] reverse = new int[128];
        Arrays.fill(forward, -1);
        Arrays.fill(reverse, -1);

        for (int i = 0; i < first.length(); ++i) {
            int a = first.charAt(i);
            int b = second.charAt(i);
            if (forward[a] == -1 && reverse[b] == -1) {
                forward[a] = b;
                reverse[b] = a;
            } else if (forward[a] != b || reverse[b] != a) {
                return false;
            }
        }
        return true;
    }
}
