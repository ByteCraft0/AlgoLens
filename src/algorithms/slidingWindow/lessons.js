export const lessons = {
  "maximum-sum-subarray-k": {
    "domain": "Signed int32 array and width 1 through n",
    "result": "Maximum sum and earliest bounds",
    "auxiliary": "O(1)",
    "outputSpace": "O(1)",
    "problem": "Largest sum over exactly k adjacent values.",
    "invariant": "Add the entering value and subtract the outgoing value. Every candidate has the same width.",
    "mistake": "Seed the best sum from the first complete window so all-negative inputs work.",
    "application": "Finding the busiest interval in a stream of measurements."
  },
  "maximum-average-subarray": {
    "domain": "Signed int32 array and width 1 through n",
    "result": "Maximum average and earliest bounds",
    "auxiliary": "O(1)",
    "outputSpace": "O(1)",
    "problem": "Largest average over exactly k adjacent values.",
    "invariant": "Comparing sums preserves the ordering because every denominator is k. Divide only the winning sum.",
    "mistake": "Rounding each intermediate average can hide a real improvement.",
    "application": "Smoothing sensor readings over consecutive samples."
  },
  "first-negative-in-window": {
    "domain": "Signed int32 array and width 1 through n",
    "result": "First negative or a missing marker per window",
    "auxiliary": "O(k)",
    "outputSpace": "O(n − k + 1)",
    "problem": "First negative reading in every complete window.",
    "invariant": "Candidate indices are increasing and refer only to negative readings. Expire the front before emitting.",
    "mistake": "An empty queue means no negative reading. Zero in the C and C++ output is a sentinel.",
    "application": "Locating the earliest warning in recent readings."
  },
  "count-distinct-in-window": {
    "domain": "Signed int32 array and width 1 through n",
    "result": "Distinct-value count per window",
    "auxiliary": "O(k)",
    "outputSpace": "O(n − k + 1)",
    "problem": "Number of distinct integers in every complete window.",
    "invariant": "The frequency map counts the values inside the window. Its size gives the answer.",
    "mistake": "An outgoing value still belongs in the map until its last copy leaves.",
    "application": "Counting unique visitors in successive time buckets."
  },
  "sliding-window-maximum": {
    "domain": "Signed int32 array and width 1 through n",
    "result": "Maximum value per window",
    "auxiliary": "O(k)",
    "outputSpace": "O(n − k + 1)",
    "problem": "Maximum value in every complete window.",
    "invariant": "Candidate indices increase while their values decrease or stay equal. A later larger value dominates smaller candidates to its left.",
    "mistake": "Expire old indices at the front. Strict comparison preserves earlier equal candidates.",
    "application": "Computing rolling peaks in telemetry."
  },
  "sliding-window-minimum": {
    "domain": "Signed int32 array and width 1 through n",
    "result": "Minimum value per window",
    "auxiliary": "O(k)",
    "outputSpace": "O(n − k + 1)",
    "problem": "Minimum value in every complete window.",
    "invariant": "Candidate indices increase while their values increase or stay equal. A later smaller value eliminates larger candidates at the back.",
    "mistake": "A decreasing deque would produce maxima. Keep earlier equal candidates until they expire.",
    "application": "Computing rolling lower bounds for measurements."
  },
  "minimum-size-subarray-sum": {
    "domain": "Positive int32 values and a positive target",
    "result": "Shortest qualifying interval or no solution",
    "auxiliary": "O(1)",
    "outputSpace": "O(1)",
    "problem": "Shortest interval whose sum reaches a positive target.",
    "invariant": "With positive inputs, extending right raises the sum. Shrinking left lowers it. Record each qualifying window before shrinking.",
    "mistake": "Negative inputs break this monotonic relation and can hide shorter solutions.",
    "application": "Finding a short interval that meets a consumption quota."
  },
  "maximum-consecutive-ones-iii": {
    "domain": "Binary array and nonnegative zero budget",
    "result": "Longest qualifying interval",
    "auxiliary": "O(1)",
    "outputSpace": "O(1)",
    "problem": "Longest binary interval containing at most k zeroes.",
    "invariant": "The zero count is the number of flips the interval would need. Move left until that count fits the budget.",
    "mistake": "Keep the input intact. No flip needs to be performed.",
    "application": "Measuring runs with a limited number of interruptions."
  },
  "fruit-into-baskets": {
    "domain": "Signed int32 array",
    "result": "Longest interval containing at most two types",
    "auxiliary": "O(1)",
    "outputSpace": "O(1)",
    "problem": "Longest interval containing at most two fruit types.",
    "invariant": "Keep a positive frequency for each active type. When a third enters, remove values from the left until two remain.",
    "mistake": "Counting transitions between types fails when a type reappears.",
    "application": "Tracking a stream constrained to two categories."
  },
  "longest-substring-without-repeating": {
    "domain": "Printable ASCII source",
    "result": "Longest unique substring and bounds",
    "auxiliary": "O(A)",
    "outputSpace": "O(result length)",
    "problem": "Longest substring with no repeated character.",
    "invariant": "Before each expansion the current substring is unique. Only the entering character can introduce a duplicate.",
    "mistake": "Move left until the old copy leaves. The left boundary never moves backward.",
    "application": "Finding the longest collision-free run of symbols."
  },
  "longest-substring-k-distinct": {
    "domain": "Printable ASCII source and nonnegative distinct count",
    "result": "Longest substring with exactly k character types, or no solution",
    "auxiliary": "O(A)",
    "outputSpace": "O(result length)",
    "problem": "Longest substring with exactly k distinct characters.",
    "invariant": "Shrink while the count exceeds k. Consider a best window only when the count equals k.",
    "mistake": "At most k permits fewer characters and can produce a result when exactly k is impossible.",
    "application": "Extracting intervals with a precise diversity requirement."
  },
  "minimum-window-substring": {
    "domain": "Printable ASCII source and target",
    "result": "Shortest cover and bounds, or no solution",
    "auxiliary": "O(A)",
    "outputSpace": "O(result length)",
    "problem": "Shortest substring that covers every required character copy.",
    "invariant": "A deficit counts the copies still needed for each character. Zero missing copies permits contraction.",
    "mistake": "A set loses multiplicity. A target containing two As requires two separate As.",
    "application": "Finding the shortest span containing a multiset of tokens."
  },
  "longest-repeating-character-replacement": {
    "domain": "Printable ASCII source and nonnegative replacement budget",
    "result": "Longest achievable substring and bounds",
    "auxiliary": "O(A)",
    "outputSpace": "O(result length)",
    "problem": "Longest interval that can become uniform with at most k replacements.",
    "invariant": "Compute the exact maximum frequency in the current window. Its length minus that frequency is the required budget.",
    "mistake": "A historical maximum can remain high after its character leaves and would mislabel a displayed window.",
    "application": "Measuring approximately uniform runs."
  },
  "permutation-in-string": {
    "domain": "Printable ASCII source and pattern",
    "result": "Match flag and earliest index",
    "auxiliary": "O(A)",
    "outputSpace": "O(1)",
    "problem": "Whether a permutation of the pattern occurs, and its earliest position.",
    "invariant": "At the pattern width, zero missing copies implies an exact multiset match.",
    "mistake": "Repeated pattern characters require counts. Comparing sets would accept false matches.",
    "application": "Recognizing a shuffled signature in a symbol stream."
  },
  "find-all-anagrams": {
    "domain": "Printable ASCII source and pattern",
    "result": "All matching start indices",
    "auxiliary": "O(A)",
    "outputSpace": "O(number of matches)",
    "problem": "Every starting position with the same character multiset as the pattern.",
    "invariant": "Slide exactly one position after checking each complete window. Incremental deficits account for the departing character.",
    "mistake": "Jumping by the pattern width skips overlapping matches.",
    "application": "Finding overlapping unordered signatures in text."
  }
};
