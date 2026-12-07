"""Trie Insertion (lowercase ASCII a-z)."""


class _TrieNode:
    def __init__(self):
        self.children = {}
        self.is_terminal = False


def _validate(word):
    if not isinstance(word, str) or not word or any(not ("a" <= ch <= "z") for ch in word):
        raise ValueError("Trie supports lowercase ASCII [a-z] words only.")


def trie_insertion(words):
    root = _TrieNode()
    count = 0
    for w in words:
        _validate(w)
        curr = root
        for ch in w:
            if ch not in curr.children:
                curr.children[ch] = _TrieNode()
            curr = curr.children[ch]
        if not curr.is_terminal:
            curr.is_terminal = True
            count += 1
    return count
