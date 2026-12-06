export const sourceLines = {
  "naive-pattern-matching": {
    "c": {
      "init": 20,
      "compare": 44,
      "mismatch": 47,
      "match": 48,
      "shift": 42,
      "complete": 58
    },
    "cpp": {
      "init": 21,
      "compare": 33,
      "mismatch": 36,
      "match": 36,
      "shift": 31,
      "complete": 38
    },
    "javascript": {
      "init": 1,
      "compare": 18,
      "mismatch": 20,
      "match": 27,
      "shift": 30,
      "complete": 33
    },
    "python": {
      "init": 1,
      "compare": 12,
      "mismatch": 14,
      "match": 15,
      "shift": 10,
      "complete": 16
    },
    "java": {
      "init": 16,
      "compare": 29,
      "mismatch": 32,
      "match": 32,
      "shift": 27,
      "complete": 34
    }
  },
  "knuth-morris-pratt": {
    "c": {
      "init": 20,
      "lps-write": 44,
      "lps-fallback": 46,
      "compare": 67,
      "match": 71,
      "prefix-fallback": 72,
      "shift": 68,
      "complete": 88
    },
    "cpp": {
      "init": 21,
      "lps-write": 36,
      "lps-fallback": 38,
      "compare": 47,
      "match": 51,
      "prefix-fallback": 52,
      "shift": 48,
      "complete": 60
    },
    "javascript": {
      "init": 1,
      "lps-write": 20,
      "lps-fallback": 25,
      "compare": 38,
      "match": 45,
      "prefix-fallback": 49,
      "shift": 61,
      "complete": 65
    },
    "python": {
      "init": 1,
      "lps-write": 16,
      "lps-fallback": 19,
      "compare": 28,
      "match": 32,
      "prefix-fallback": 33,
      "shift": 17,
      "complete": 38
    },
    "java": {
      "init": 16,
      "lps-write": 31,
      "lps-fallback": 33,
      "compare": 42,
      "match": 46,
      "prefix-fallback": 47,
      "shift": 43,
      "complete": 55
    }
  },
  "rabin-karp": {
    "c": {
      "init": 20,
      "hash-init": 43,
      "hash-match": 57,
      "verify-compare": 59,
      "collision-reject": 62,
      "match": 63,
      "hash-roll": 47,
      "complete": 79
    },
    "cpp": {
      "init": 21,
      "hash-init": 39,
      "hash-match": 47,
      "verify-compare": 49,
      "collision-reject": 52,
      "match": 52,
      "hash-roll": 43,
      "complete": 60
    },
    "javascript": {
      "init": 1,
      "hash-init": 26,
      "hash-match": 31,
      "verify-compare": 35,
      "collision-reject": 37,
      "match": 44,
      "hash-roll": 53,
      "complete": 66
    },
    "python": {
      "init": 1,
      "hash-init": 16,
      "hash-match": 24,
      "verify-compare": 26,
      "collision-reject": 28,
      "match": 29,
      "hash-roll": 20,
      "complete": 34
    },
    "java": {
      "init": 16,
      "hash-init": 34,
      "hash-match": 42,
      "verify-compare": 44,
      "collision-reject": 47,
      "match": 47,
      "hash-roll": 38,
      "complete": 55
    }
  },
  "z-algorithm": {
    "c": {
      "init": 20,
      "z-init": 50,
      "z-box-reuse": 59,
      "z-compare": 61,
      "z-box-update": 66,
      "match": 80,
      "complete": 93
    },
    "cpp": {
      "init": 22,
      "z-init": 37,
      "z-box-reuse": 45,
      "z-compare": 47,
      "z-box-update": 52,
      "match": 57,
      "complete": 61
    },
    "javascript": {
      "init": 1,
      "z-init": 31,
      "z-box-reuse": 36,
      "z-compare": 39,
      "z-box-update": 45,
      "match": 50,
      "complete": 53
    },
    "python": {
      "init": 1,
      "z-init": 10,
      "z-box-reuse": 17,
      "z-compare": 18,
      "z-box-update": 22,
      "match": 24,
      "complete": 24
    },
    "java": {
      "init": 16,
      "z-init": 30,
      "z-box-reuse": 38,
      "z-compare": 40,
      "z-box-update": 45,
      "match": 50,
      "complete": 52
    }
  },
  "boyer-moore": {
    "c": {
      "init": 20,
      "bc-table": 42,
      "gs-table": 69,
      "compare": 85,
      "match": 89,
      "mismatch": 92,
      "shift": 94,
      "complete": 106
    },
    "cpp": {
      "init": 22,
      "bc-table": 36,
      "gs-table": 56,
      "compare": 63,
      "match": 67,
      "mismatch": 70,
      "shift": 72,
      "complete": 75
    },
    "javascript": {
      "init": 1,
      "bc-table": 19,
      "gs-table": 41,
      "compare": 49,
      "match": 55,
      "mismatch": 65,
      "shift": 58,
      "complete": 72
    },
    "python": {
      "init": 1,
      "bc-table": 12,
      "gs-table": 31,
      "compare": 39,
      "match": 42,
      "mismatch": 45,
      "shift": 47,
      "complete": 48
    },
    "java": {
      "init": 16,
      "bc-table": 30,
      "gs-table": 50,
      "compare": 57,
      "match": 61,
      "mismatch": 64,
      "shift": 66,
      "complete": 69
    }
  },
  "horspool": {
    "c": {
      "init": 20,
      "shift-table": 39,
      "compare": 51,
      "mismatch": 54,
      "match": 55,
      "shift": 57,
      "complete": 66
    },
    "cpp": {
      "init": 21,
      "shift-table": 35,
      "compare": 41,
      "mismatch": 44,
      "match": 44,
      "shift": 45,
      "complete": 47
    },
    "javascript": {
      "init": 1,
      "shift-table": 19,
      "compare": 27,
      "mismatch": 29,
      "match": 36,
      "shift": 41,
      "complete": 45
    },
    "python": {
      "init": 1,
      "shift-table": 12,
      "compare": 18,
      "mismatch": 20,
      "match": 21,
      "shift": 22,
      "complete": 23
    },
    "java": {
      "init": 16,
      "shift-table": 30,
      "compare": 36,
      "mismatch": 39,
      "match": 39,
      "shift": 40,
      "complete": 42
    }
  },
  "finite-automaton-pattern-matching": {
    "c": {
      "init": 20,
      "dfa-table": 53,
      "state-transition": 68,
      "match": 70,
      "complete": 81
    },
    "cpp": {
      "init": 21,
      "dfa-table": 43,
      "state-transition": 50,
      "match": 27,
      "complete": 55
    },
    "javascript": {
      "init": 1,
      "dfa-table": 28,
      "state-transition": 36,
      "match": 50,
      "complete": 63
    },
    "python": {
      "init": 1,
      "dfa-table": 18,
      "state-transition": 24,
      "match": 26,
      "complete": 27
    },
    "java": {
      "init": 16,
      "dfa-table": 35,
      "state-transition": 42,
      "match": 22,
      "complete": 45
    }
  },
  "manachers-algorithm": {
    "c": {
      "init": 6,
      "transform": 33,
      "mirror-reuse": 46,
      "expand": 50,
      "center-update": 54,
      "best-palindrome": 58,
      "complete": 68
    },
    "cpp": {
      "init": 15,
      "transform": 26,
      "mirror-reuse": 37,
      "expand": 41,
      "center-update": 45,
      "best-palindrome": 49,
      "complete": 53
    },
    "javascript": {
      "init": 1,
      "transform": 21,
      "mirror-reuse": 27,
      "expand": 43,
      "center-update": 59,
      "best-palindrome": 73,
      "complete": 87
    },
    "python": {
      "init": 1,
      "transform": 11,
      "mirror-reuse": 21,
      "expand": 23,
      "center-update": 26,
      "best-palindrome": 29,
      "complete": 35
    },
    "java": {
      "init": 6,
      "transform": 18,
      "mirror-reuse": 28,
      "expand": 32,
      "center-update": 36,
      "best-palindrome": 40,
      "complete": 44
    }
  },
  "longest-common-prefix": {
    "c": {
      "init": 7,
      "lcp-init": 28,
      "compare": 31,
      "prefix-shrink": 34,
      "complete": 42
    },
    "cpp": {
      "init": 8,
      "lcp-init": 18,
      "compare": 22,
      "prefix-shrink": 25,
      "complete": 27
    },
    "javascript": {
      "init": 1,
      "lcp-init": 13,
      "compare": 20,
      "prefix-shrink": 33,
      "complete": 41
    },
    "python": {
      "init": 1,
      "lcp-init": 10,
      "compare": 14,
      "prefix-shrink": 16,
      "complete": 19
    },
    "java": {
      "init": 2,
      "lcp-init": 13,
      "compare": 17,
      "prefix-shrink": 20,
      "complete": 22
    }
  },
  "longest-palindromic-substring": {
    "c": {
      "init": 21,
      "center-select": 35,
      "expand": 9,
      "mismatch": 9,
      "best-palindrome": 13,
      "complete": 46
    },
    "cpp": {
      "init": 13,
      "center-select": 35,
      "expand": 24,
      "mismatch": 24,
      "best-palindrome": 28,
      "complete": 40
    },
    "javascript": {
      "init": 1,
      "center-select": 14,
      "expand": 40,
      "mismatch": 27,
      "best-palindrome": 54,
      "complete": 78
    },
    "python": {
      "init": 1,
      "center-select": 21,
      "expand": 13,
      "mismatch": 13,
      "best-palindrome": 17,
      "complete": 29
    },
    "java": {
      "init": 4,
      "center-select": 15,
      "expand": 19,
      "mismatch": 19,
      "best-palindrome": 23,
      "complete": 30
    }
  },
  "string-rotation": {
    "c": {
      "init": 20,
      "length-check": 26,
      "lps-write": 39,
      "compare": 53,
      "prefix-fallback": 61,
      "rotation-match": 28,
      "complete": 68
    },
    "cpp": {
      "init": 21,
      "length-check": 23,
      "lps-write": 31,
      "compare": 43,
      "prefix-fallback": 48,
      "rotation-match": 46,
      "complete": 53
    },
    "javascript": {
      "init": 1,
      "length-check": 7,
      "lps-write": 19,
      "compare": 36,
      "prefix-fallback": 46,
      "rotation-match": 41,
      "complete": 51
    },
    "python": {
      "init": 1,
      "length-check": 4,
      "lps-write": 16,
      "compare": 28,
      "prefix-fallback": 34,
      "rotation-match": 31,
      "complete": 37
    },
    "java": {
      "init": 2,
      "length-check": 12,
      "lps-write": 20,
      "compare": 32,
      "prefix-fallback": 37,
      "rotation-match": 35,
      "complete": 42
    }
  },
  "string-periodicity": {
    "c": {
      "init": 7,
      "lps-write": 29,
      "period-check": 41,
      "complete": 56
    },
    "cpp": {
      "init": 14,
      "lps-write": 26,
      "period-check": 36,
      "complete": 39
    },
    "javascript": {
      "init": 1,
      "lps-write": 17,
      "period-check": 35,
      "complete": 36
    },
    "python": {
      "init": 1,
      "lps-write": 14,
      "period-check": 24,
      "complete": 35
    },
    "java": {
      "init": 4,
      "lps-write": 17,
      "period-check": 27,
      "complete": 30
    }
  },
  "run-length-encoding": {
    "c": {
      "init": 6,
      "run-start": 25,
      "run-extend": 27,
      "output-write": 31,
      "complete": 38
    },
    "cpp": {
      "init": 12,
      "run-start": 21,
      "run-extend": 23,
      "output-write": 26,
      "complete": 29
    },
    "javascript": {
      "init": 1,
      "run-start": 11,
      "run-extend": 14,
      "output-write": 17,
      "complete": 20
    },
    "python": {
      "init": 1,
      "run-start": 8,
      "run-extend": 10,
      "output-write": 12,
      "complete": 14
    },
    "java": {
      "init": 6,
      "run-start": 9,
      "run-extend": 18,
      "output-write": 21,
      "complete": 24
    }
  },
  "string-anagram-checking": {
    "c": {
      "init": 19,
      "length-check": 25,
      "freq-update": 29,
      "freq-verify": 33,
      "complete": 36
    },
    "cpp": {
      "init": 20,
      "length-check": 22,
      "freq-update": 25,
      "freq-verify": 29,
      "complete": 31
    },
    "javascript": {
      "init": 1,
      "length-check": 7,
      "freq-update": 16,
      "freq-verify": 27,
      "complete": 28
    },
    "python": {
      "init": 1,
      "length-check": 4,
      "freq-update": 8,
      "freq-verify": 10,
      "complete": 10
    },
    "java": {
      "init": 2,
      "length-check": 12,
      "freq-update": 15,
      "freq-verify": 19,
      "complete": 21
    }
  },
  "isomorphic-strings": {
    "c": {
      "init": 19,
      "length-check": 25,
      "map-assign": 38,
      "map-conflict": 40,
      "map-verify": 40,
      "complete": 45
    },
    "cpp": {
      "init": 21,
      "length-check": 23,
      "map-assign": 33,
      "map-conflict": 35,
      "map-verify": 35,
      "complete": 39
    },
    "javascript": {
      "init": 1,
      "length-check": 7,
      "map-assign": 18,
      "map-conflict": 20,
      "map-verify": 33,
      "complete": 36
    },
    "python": {
      "init": 1,
      "length-check": 4,
      "map-assign": 12,
      "map-conflict": 14,
      "map-verify": 14,
      "complete": 16
    },
    "java": {
      "init": 4,
      "length-check": 14,
      "map-assign": 24,
      "map-conflict": 26,
      "map-verify": 26,
      "complete": 30
    }
  }
};
