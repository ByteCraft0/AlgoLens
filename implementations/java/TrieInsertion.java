public class TrieInsertion {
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

    public static int trieInsertion(String[] words) {
        Node root = new Node();
        int count = 0;
        for (String w : words) {
            validate(w);
            Node curr = root;
            for (int i = 0; i < w.length(); i++) {
                int idx = w.charAt(i) - 'a';
                if (curr.children[idx] == null) curr.children[idx] = new Node();
                curr = curr.children[idx];
            }
            if (!curr.isTerminal) {
                curr.isTerminal = true;
                count++;
            }
        }
        return count;
    }
}
