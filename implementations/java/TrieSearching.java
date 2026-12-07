public class TrieSearching {
    private static class Node {
        Node[] children = new Node[26];
        boolean isTerminal;
    }

    private static void validate(String w) {
        if (w == null || w.isEmpty()) throw new IllegalArgumentException("Empty word");
        for (int i = 0; i < w.length(); i++) {
            char c = w.charAt(i);
            if (c < 'a' || c > 'z') throw new IllegalArgumentException("Lowercase [a-z] only");
        }
    }

    public static boolean trieSearching(String[] words, String query) {
        validate(query);
        Node root = new Node();
        for (String w : words) {
            validate(w);
            Node curr = root;
            for (int i = 0; i < w.length(); i++) {
                int idx = w.charAt(i) - 'a';
                if (curr.children[idx] == null) curr.children[idx] = new Node();
                curr = curr.children[idx];
            }
            curr.isTerminal = true;
        }
        Node curr = root;
        for (int i = 0; i < query.length(); i++) {
            curr = curr.children[query.charAt(i) - 'a'];
            if (curr == null) return false;
        }
        return curr.isTerminal;
    }
}
