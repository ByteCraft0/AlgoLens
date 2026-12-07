"""Trie Prefix Matching (deterministic lexicographical order)."""


class _TrieNode:
    def __init__(self):
        self.children = {}
        self.is_terminal = False


def _validate(word, allow_empty=False):
    if not isinstance(word, str):
        raise ValueError("Word must be a string.")
    if word == "":
        if allow_empty:
            return
        raise ValueError("Word cannot be empty.")
    if any(not ("a" <= ch <= "z") for ch in word):
        raise ValueError("Trie supports lowercase ASCII [a-z] only.")


def trie_prefix_matching(words, prefix):
    _validate(prefix, allow_empty=True)
    root = _TrieNode()
    for w in words:
        _validate(w)
        curr = root
        for ch in w:
            if ch not in curr.children:
                curr.children[ch] = _TrieNode()
            curr = curr.children[ch]
        curr.is_terminal = True

    curr = root
    for ch in prefix:
        if ch not in curr.children:
            return []
        curr = curr.children[ch]

    out = []

    def dfs(node, path):
        if node.is_terminal:
            out.append(path)
        for ch in sorted(node.children.keys()):
            dfs(node.children[ch], path + ch)

    dfs(curr, prefix)
    return out
