import java.util.*;

public class TriePrefixMatching {
    private static class Node {
        Node[] children = new Node[26];
        boolean isTerminal;
    }

    private static void validate(String w, boolean allowEmpty) {
        if (w == null) throw new IllegalArgumentException("Null word");
        if (w.isEmpty()) {
            if (allowEmpty) return;
            throw new IllegalArgumentException("Empty word");
        }
        for (int i = 0; i < w.length(); i++) {
            char c = w.charAt(i);
            if (c < 'a' || c > 'z') throw new IllegalArgumentException("Lowercase [a-z] only");
        }
    }

    private static void dfs(Node n, StringBuilder path, List<String> out) {
        if (n.isTerminal) out.add(path.toString());
        for (int i = 0; i < 26; i++) {
            if (n.children[i] != null) {
                path.append((char) ('a' + i));
                dfs(n.children[i], path, out);
                path.deleteCharAt(path.length() - 1);
            }
        }
    }

    public static String[] triePrefixMatching(String[] words, String prefix) {
        validate(prefix, true);
        Node root = new Node();
        for (String w : words) {
            validate(w, false);
            Node curr = root;
            for (int i = 0; i < w.length(); i++) {
                int idx = w.charAt(i) - 'a';
                if (curr.children[idx] == null) curr.children[idx] = new Node();
                curr = curr.children[idx];
            }
            curr.isTerminal = true;
        }
        Node curr = root;
        for (int i = 0; i < prefix.length(); i++) {
            curr = curr.children[prefix.charAt(i) - 'a'];
            if (curr == null) return new String[0];
        }
        List<String> out = new ArrayList<>();
        dfs(curr, new StringBuilder(prefix), out);
        return out.toArray(new String[0]);
    }
}
