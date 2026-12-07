"""Trie Exact Word Searching (lowercase ASCII a-z)."""


class _TrieNode:
    def __init__(self):
        self.children = {}
        self.is_terminal = False


def _validate(word):
    if not isinstance(word, str) or not word or any(not ("a" <= ch <= "z") for ch in word):
        raise ValueError("Trie supports lowercase ASCII [a-z] words only.")


def trie_searching(words, query):
    _validate(query)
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
    for ch in query:
        if ch not in curr.children:
            return False
        curr = curr.children[ch]
    return curr.is_terminal
