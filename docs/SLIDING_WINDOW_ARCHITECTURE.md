# Sliding window architecture

AlgoLens 1.3.0 adds 15 algorithms, with five AI-assisted educational implementations per algorithm. The previous 295 sources remain under their original paths. Each workspace is reachable at `/workspace/sliding-window/<id>` in the hash router. The explorer and technique laboratory use the same route prefix.

## Inputs and results

Every interval uses half-open bounds `[start, end)`. Equal optima retain the earliest start. Numeric examples use signed 32-bit integers. Sums use widened arithmetic; the JavaScript rolling-sum functions cap the width at 4,194,303 to keep all possible int32 window sums exact. Fixed windows require 1 ≤ k ≤ n. The positive-target minimum requires strictly positive elements. The bit-budget algorithm accepts only 0 and 1. All character algorithms validate printable ASCII (space through tilde); indexing refers to the same characters in all five languages.

Empty input has no legal positive fixed width. Longest-window lengths default to zero. Exactly zero distinct characters gives the empty prefix; a positive impossible distinct count has no solution. An empty target gives the empty minimum cover. An empty pattern matches every boundary, including the end; the Boolean API reports the earliest boundary. Absent first negatives are null/None in managed nullable outputs and zero in C/C++, where no valid negative can equal zero.

C callers check the status before accessing results. `found` identifies a valid interval or match; use its bounds to slice the original string. Free `items` after a successful sequence result. C++ returns owned strings and vectors and uses start = -1 for an absent interval. Java, Python and JavaScript return null/None for an absent interval; a failed permutation search returns false and index -1.

## Playback, rendering and measurement

The lightweight catalogue supplies routes and example inputs. Loading one adapter retrieves the selected educational sources and executable JavaScript module. An optional observer records operations directly in that implementation. Native callers omit the observer. The adapter copies presentation state into frames, which the existing VisualizationEngine validates and freezes. Reversing or seeking selects a stored frame. The Monaco source panel switches languages without rerunning the algorithm. Source-line tables map operations to the corresponding native statements.

Each named cumulative counter increments once per displayed operation of that name. Enter denotes an iteration advancing the right edge. Sum events denote initialization additions or rolling updates. Frequency increments, updates and removals track entering values, outgoing counts and keys removed. Queue events distinguish insertion, front expiration and removal of dominated values. Contract-window records a successful contraction condition. Match and emit record accepted matches and per-window outputs. Best-window records strict improvements; initialization and completion add no operations. These counts describe the traced algorithm, not CPU instructions.

The workspace shows queue indices and values, frequencies, sums, constraints, best intervals or match data when provided by the selected technique. The laboratory uses the existing engine as its common timeline. Shorter traces hold their final frame. Every algorithm solves a distinct output contract, so the comparable-cohort view explains the absence of a direct ranking.

The browser permits 50 numeric items, 100 source characters and 50 pattern characters. Generation rejects frame overflow before the engine's 5,000-frame cap. Snapshot construction, source rendering and frequency display have costs in addition to the native algorithm. Maximum-length inputs are measured separately from default examples.

## Curriculum

| Algorithm | Invariant | Typical mistake |
|---|---|---|
| Maximum Sum Subarray of Size K | Add the entering value and subtract the outgoing value. Every candidate has the same width. | Seed the best sum from the first complete window so all-negative inputs work. |
| Maximum Average Subarray | Comparing sums preserves the ordering because every denominator is k. Divide only the winning sum. | Rounding each intermediate average can hide a real improvement. |
| First Negative Integer in Every Window | Candidate indices are increasing and refer only to negative readings. Expire the front before emitting. | An empty queue means no negative reading. Zero in the C and C++ output is a sentinel. |
| Count Distinct Elements in Every Window | The frequency map counts the values inside the window. Its size gives the answer. | An outgoing value still belongs in the map until its last copy leaves. |
| Sliding Window Maximum | Candidate indices increase while their values decrease or stay equal. A later larger value dominates smaller candidates to its left. | Expire old indices at the front. Strict comparison preserves earlier equal candidates. |
| Sliding Window Minimum | Candidate indices increase while their values increase or stay equal. A later smaller value eliminates larger candidates at the back. | A decreasing deque would produce maxima. Keep earlier equal candidates until they expire. |
| Minimum Size Subarray Sum | With positive inputs, extending right raises the sum. Shrinking left lowers it. Record each qualifying window before shrinking. | Negative inputs break this monotonic relation and can hide shorter solutions. |
| Maximum Consecutive Ones III | The zero count is the number of flips the interval would need. Move left until that count fits the budget. | Keep the input intact. No flip needs to be performed. |
| Fruit Into Baskets | Keep a positive frequency for each active type. When a third enters, remove values from the left until two remain. | Counting transitions between types fails when a type reappears. |
| Longest Substring Without Repeating Characters | Before each expansion the current substring is unique. Only the entering character can introduce a duplicate. | Move left until the old copy leaves. The left boundary never moves backward. |
| Longest Substring with K Distinct Characters | Shrink while the count exceeds k. Consider a best window only when the count equals k. | At most k permits fewer characters and can produce a result when exactly k is impossible. |
| Minimum Window Substring | A deficit counts the copies still needed for each character. Zero missing copies permits contraction. | A set loses multiplicity. A target containing two As requires two separate As. |
| Longest Repeating Character Replacement | Compute the exact maximum frequency in the current window. Its length minus that frequency is the required budget. | A historical maximum can remain high after its character leaves and would mislabel a displayed window. |
| Permutation in String | At the pattern width, zero missing copies implies an exact multiset match. | Repeated pattern characters require counts. Comparing sets would accept false matches. |
| Find All Anagrams in a String | Slide exactly one position after checking each complete window. Incremental deficits account for the departing character. | Jumping by the pattern width skips overlapping matches. |

Deque candidates enter once and can be removed once, which bounds total push/pop work by a constant times n. Equal extrema retain the earlier candidate. Frequency-map time is expected linear with hashing; repeated collisions can degrade worst-case lookup. Replacements compute a fresh maximum over a bounded alphabet. This keeps displayed best spans achievable. Pattern matching takes O(n + m) for source length n and pattern length m. Emitted sequences and copied substrings require output storage in addition to the working queue, table or scalar state.

## Native integration and tests

C and C++ library translation units include the educational sources. Java stages them under the internal package and exposes a public facade. Python uses the educational module loader; ESM re-exports the functions. The portable wheel and npm tarball stage the same sources during packaging. The shared JSON contract names each entry point and its public result.

Vitest enumerates short arrays and strings against independent brute-force window oracles. Shared fixtures include hand-selected defaults and deterministic seed-230 examples. CMake builds C and C++ consumer executables generated from those fixtures and CTest runs them in Debug and Release. Java builds a separate consumer against the JAR. Test calls and comparisons execute outside disableable assertions.


## Window presentation semantics

The adapter exposes explicit presentation statuses separately
from algorithm operation counters.

| Status | Meaning |
|---|---|
| building | Fixed window or pattern width is not yet reached |
| ready | Fixed-size window has reached its required width |
| valid | Current variable-window constraint is satisfied |
| invalid | Current constraint is not satisfied |
| matched | Required pattern or target is satisfied |
| not-matched | Pattern comparison does not match |
| completed | Algorithm execution has finished |

Status metadata does not increment operation counters or
change native algorithm results.

Legacy frames containing only Boolean validity metadata
remain supported by the visualizer.

The explorer supports text search, input-domain filtering
and technique filtering. The laboratory supports one to
three distinct algorithms on a shared playback timeline.

Changing laboratory participants or modes disposes of the
previous playback session. Shorter traces retain their final
frame while longer traces continue.

The laboratory does not rank algorithms that solve different
problems. Trace generation and validation timings are not
native algorithm execution benchmarks.
