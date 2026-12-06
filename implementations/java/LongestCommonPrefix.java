public class LongestCommonPrefix {
    public static String longestCommonPrefix(String[] strings) {
        if (strings == null) throw new IllegalArgumentException("Missing input");
        for (String item : strings) {
            if (item == null) throw new IllegalArgumentException("Missing string element");
            for (int i = 0; i < item.length(); ++i) {
                char ch = item.charAt(i);
                if (ch < 32 || ch > 126) throw new IllegalArgumentException("Use printable ASCII characters");
            }
        }
        if (strings.length == 0) return "";

        int prefixLen = strings[0].length();
        for (int i = 1; i < strings.length && prefixLen > 0; ++i) {
            int limit = Math.min(prefixLen, strings[i].length());
            int j = 0;
            while (j < limit && strings[0].charAt(j) == strings[i].charAt(j)) {
                ++j;
            }
            prefixLen = j;
        }
        return strings[0].substring(0, prefixLen);
    }
}
