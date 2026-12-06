/**
 * Cross-platform canonical C99 integrity policy helper.
 *
 * Canonical hashes are derived directly from the trusted pre-migration baseline
 * Git blobs in commit 452e396ffb2e58f19c6c1422152ca207d9cd7a09 (`git ls-tree` /
 * `git show 452e396:implementations/c/<file>`), which use UNIX LF line endings
 * in the Git index.
 *
 * Verification normalizes ONLY Windows CRLF pairs (0x0D 0x0A -> 0x0A) while
 * preserving every other byte verbatim (spaces, tabs, lone CR, UTF-8 bytes,
 * and final newlines). This guarantees identical SHA-256 verification across
 * Windows (core.autocrlf=true), Linux (LF), and macOS while detecting any
 * genuine code, comment, or whitespace mutation.
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

export const TRUSTED_BASELINE_COMMIT = '452e396ffb2e58f19c6c1422152ca207d9cd7a09';

export const BASELINE_C_LF_HASHES = Object.freeze({
  // Phase 02.3 C implementations verified against independent window fixtures.
  'maximum_sum_subarray_k.c': 'DD2635B5C28F89D35240BA8981AAB30D91407CB7480E562E673B313C7B19B335',
  'maximum_average_subarray.c': 'A1E3FFF82F7E44951E51134F55F522D9DBBE0A21D4D4A3FB7CEDFFF33060F542',
  'first_negative_in_window.c': '995D39C96526164975C74DEF94DBC45CE13287657F023E0D9FAEDAFB092326A8',
  'count_distinct_in_window.c': '6ED1B99A0D782A0C1A43E62FCAFA5E3FD55E32E5EB8F6AA62C9085930226B19A',
  'sliding_window_maximum.c': 'F9403AD5CF08ECCB163A46ABBE3A5A7FF76CE7F44FCD9D6AB2D44A24ECC53C52',
  'sliding_window_minimum.c': '4ADE1C6C0E196CAC7B6F187FA95075E2F5A6799F564A29CC5C79320E44544DA0',
  'minimum_size_subarray_sum.c': '8A266F2F8A196D8F8C675414C9C9657788044AD0AD15D9FF52381EC361D727BA',
  'maximum_consecutive_ones_iii.c': '733343BA20696A5B753698AC2F0D3E6A7AB030862FCE8CAB010F324FE8711392',
  'fruit_into_baskets.c': 'C91B0C6069DD2E940242D1676C77F34D0452BC9DAFF6D1C0F88C68AA163A57AB',
  'longest_substring_without_repeating.c': 'DE931219373035B2B99AF960CABC32BCBCAF1BCE0BFC00F7EFAB3A5DF83A766D',
  'longest_substring_k_distinct.c': '167BEAA792D5844F1D64079155911ED94E8BEBB11C0647F085D4EC48FDE81D15',
  'minimum_window_substring.c': '454521BBCFFE2AD712C3C93A1EA01A69719CD42DEAF900F1E6B13BB3A0050D6F',
  'longest_repeating_character_replacement.c': 'E05B801016F9E5FCE81B3587515978993F1E23A9B764647077AC9B811CE53F86',
  'permutation_in_string.c': '1EB8CB30A5E0F89FECA4E874F1F2B5D6FE173DD3B8993C39874CCF611A654F98',
  'find_all_anagrams.c': '4E1D0EC7E44DE1B235A8987258C039C0A88A8C4BFF49BBCA5E6DA13B0EB557DB',
  // Sorting (25)
  'bitonic_sort.c': '6DC5A25D53FD343EB2628A2EA39700B8D4845E270096E44FBE9087564A711C4C',
  'bubble_sort.c': '442E5BF8796F27BF1A7DBE039B993052F940D30C227B77ECD41014BDF862BF6B',
  'bucket_sort.c': 'F46AD8DC062B83C5C3FE6EC1E7C69CB6E571F240B2509DF5A9945E61735CCCD7',
  'cocktail_shaker_sort.c': '4F64AF9D590DE964AF1F25E09305925DF4C68A5670D2519D373860566E8236F4',
  'comb_sort.c': '10BC01DB54D3F0434BF3A73099B0FD9823BA5983E5844319CAE8C36CDB7989DA',
  'counting_sort.c': '208E033AFDFBC4B72375B35B9479A617D9FADCC71F11417212169730DE6524EB',
  'cycle_sort.c': '574308C7E57B0113199D7384D571245AA0A2D7E4BD50170A80BA382476DF093A',
  'gnome_sort.c': '85662DE366BCCCBFE4D05D7B588A0443E45AC6AD71FFC46D7506C2FAAA19345F',
  'heap_sort.c': 'A4D9277382D9FFC5D968C25BC7873592B55BC46B3734D7AC454820AD1BA2E78C',
  'insertion_sort.c': '3671A918D93B9F6177D06E7C85E6DF9E384646BDB4E010EBD205C36C22820A96',
  'intro_sort.c': '7DEB0BAD69FADC3B850811BC27D41B6966294240DC69D14104EFD1BCDCF4267B',
  'merge_sort.c': 'A80CAA8464446E02AB939222A8F27E239F9AAE700DF4CA16FE4CB69903469561',
  'odd_even_sort.c': 'D23DFD8E587BB4689E68084B0AB682083DE09AC6D6D31E8AC019CA6D23526BD9',
  'pancake_sort.c': 'E9283D3E890EF8DB5BEA2E0534920DCABF3F1B0BC3AA94D831E087F388DD1037',
  'pigeonhole_sort.c': 'F8AFD4286A12A0BFB9BCAF3539D2A5FD970A5DCD62012F71E31FBBB3D14851D3',
  'quick_sort_hoare.c': '8A3EE88D58CD4F0CC1CE4D0782A4AF03FC30F9C401371399B16D7D5F563A52F6',
  'quick_sort_lomuto.c': 'F9BF1AF52557BCA0B40618332AD5013695E638C2731E7E8674652E17119DB1BD',
  'quick_sort_randomized.c': '669966291E1AA77EEF1559E9BA114DFA1C87F7E4F68A78DF6A3009C91FEB6742',
  'quick_sort_three_way.c': '563EE592D03D8B4B4E2310050F45C405014A0E7E704544333A63009FD821F6E0',
  'radix_sort.c': 'E49CAA87E13B77E3ABAC77F5F168EB3748A5FB2082C07A5DCCD1198AAAF6B44F',
  'selection_sort.c': '5CA59CE881B849402F725C1F644002DA50B6C14407D8D890427AC9EBCBA656E3',
  'shell_sort.c': 'BDE9347B47E84F23126B6BF06A8D5C6E65E3C8F5E2EC94ED4DC7106E2EB99CFB',
  'strand_sort.c': '87DC934C65276A8DDB6DFD0BF32A630ADEE9104435D85C2A889F971812EBB618',
  'tim_sort.c': 'BBEE5EA919DA31D885B495805D70A4672308BB713D219F9A21DB2A9E2608D016',
  'tree_sort.c': '541AB575F78A2ACAEFF7BECF43E3F57FBF3A1F86ED043F5D0C2423425F62C944',
  // Searching (20)
  'binary_search_iterative.c': '39F57DA0D0D9082469665153CCB0EF27B6A8543BFD3284EF579A76D0A2CC2FE4',
  'binary_search_recursive.c': '0BB9F8178EABE60E619168D53F38B32A72D235ECD31510722AF0D10D87B1B467',
  'block_search.c': 'F81CEEFA885189383106DBB61AEE440EC451BFA96EB7BA4AB2E1B3171A4184FE',
  'exponential_search.c': '046C5F0B1C743FB766AE9C771A912020F5DA74B0B24AA460FBF1A21DB7DFAFF1',
  'fibonacci_search.c': '0C77641084998EB8A4072D02201CF153A4AAC61885BAE77271CA487D535E5578',
  'first_occurrence_search.c': '7D8E74DFAE4EDB9E9AADD5FDA18F849131814F6EEAC3582CCFF4D88ED1B71DE6',
  'galloping_search.c': 'C69E332B8A86C10212E8D6F66FB191D9F9EA23D6359D00E11F57837DF5BD920D',
  'interpolation_search.c': '3BD6E944CAE8B0F8ABDEFC2D57E0DCD4111E19FF48F970F1E3F6039221B34DCF',
  'jump_search.c': 'D34A634C2A6A8B60E73647FCCED1A94DBE4EB2F80899D4088AED01C199AB30B0',
  'last_occurrence_search.c': 'F162309155DF95DCC30174C72E5BF3F678E1B3A5D27FACE19D15BCDD5168D8A1',
  'linear_search.c': 'F5309AD4FF466A95223E657DE38E63C26E5CF4422952C0C8A8E4CE3B1857783B',
  'lower_bound.c': '8DCEDE204DD9E8DA5C5F5B55846BF80B46EE25A921462B7EE736A62E7DC21BAF',
  'meta_binary_search.c': '51A544FC0F34E812D1FBEA89343015DF632C56D13036B049FDA261B93BB50557',
  'nearly_sorted_array_search.c': '9DA4E473502589A04E399D4D2D2EBE88E473FC27A4CD6C7DBF280202EAF9EB62',
  'rotated_array_search.c': '69D50C7BA6D9517FFFB12AB146533400012E652F4AD0C7BF7A8A2E6CCC67BB9A',
  'sentinel_linear_search.c': '97D2C3B1F9D002BE2356C2D54538F52F96CFEF47B133FB19812D2744CC9E078D',
  'sorted_matrix_search.c': '50A0A4FEEF79340B945AE08CEFCD6978F9412A1D785723EB20354362461645C3',
  'ternary_search.c': 'B43DD001D3809A1F6F3F2062E769C20FA06B9025783443C5C961B4DECC83967E',
  'uniform_binary_search.c': '44423177DC2559584FD8EDF6880BF146F31C4D0204031A7D69BF87B2763BCDE8',
  'upper_bound.c': '4F91B7697F79827754A1E50857F06ADBE6E3D467D6FA4F4CEA224F38449013BC',
  // Two Pointers (14)
  'container_with_most_water.c': '2CF2B87F3109AA4A1F3C86AFC9E7EF9838CD154CA0372F542CAA11187B05B31A',
  'dutch_national_flag.c': 'FA871D812AD3A6A9D38D436D367FD4433FEC1E835744FCB6AF0BE66C24392737',
  'four_sum.c': '7EACFD3FCEB63B65F53501060206974773CA7378DC55FE2131A28133C08C5B36',
  'intersection_sorted_arrays.c': 'E4A83A41EBDEE4CDFC831128AC9194E8B563C2183B18B1C751969F41775F0F67',
  'merge_two_sorted_arrays.c': '086E9D09587EA33F277FC73AE6EB20B7FD4F88A9FEA9445D1D30288D92378E0E',
  'move_zeroes.c': '5C10DCF389E40F60534248ECA369EE4F3DA9555D646091C54FFDA89EA5F7A930',
  'pair_with_target_sum.c': '182356E58B49A20B3B5CEA0B0893856C87E1B91EFA673F18A8118E616C403E6D',
  'partition_array.c': 'C7C50F9EC531E8DB5C2D358F4E3A89C1F19B750492AE85B3E9473BEB8912A1A6',
  'remove_duplicates_sorted_array.c': '5D78D5A9B0B338F9E833C9F2967A0A935538C48FE50CA0EFDCBA57FE8A1C2FD8',
  'remove_element.c': '8B18D140841DBDB7C9DEA851AA3C1611DDC13B3336BCA825FE1C4750997318B6',
  'reverse_array.c': '44707FD65BEE8FF11489FEEBD7A08BE32AC65E96671DEBE8C76D43B0971119F5',
  'sorted_squares.c': '289A160342AB6B05B39422C1DFFA0378A146784F117C2B12849D8E93E478D31A',
  'three_sum.c': 'DA2E27F4AE5344B36849340E8E6F63240E89ADC90139D47E9D9D96542670F9E3',
  'trapping_rain_water.c': '1A9CE39BE4A4755D0C51C6CBD025A3DC931CC28261B44D0BEA5FD24F914348D6',
  // Phase 02.4 String Algorithms (15)
  'naive_pattern_matching.c': '73E963588B40E7F6FAB3418EF7F188C338A6C3EFA4056D76945CE9D43419C903',
  'knuth_morris_pratt.c': '83BC51E75AB3F36D0047B9C52F844A58D04F8C5A4DFA133C813DF6637D6649E0',
  'rabin_karp.c': '406760B65FF808F6448456BB28723FBEAFCBA9D5AC490AD6474FEC7EB7EF46E4',
  'z_algorithm.c': 'E2F438529AFC7435C17EE668C9903780BA5788CB577BC51366A1502E63474E2A',
  'boyer_moore.c': '2C1CB6A0525E8BD5669A869886C50B6CF462F6F74873288AB2FF2B1DAF5F8EDF',
  'horspool.c': '71AC0AA3723411FD7B09550B49F01C93FE2D97370DAD63E4E0D619C0288B3840',
  'finite_automaton_pattern_matching.c': '89CB4CA0CCB5C3BF3E0D240D63EA9900E9B2F46F14DD229355C033047F5EE161',
  'manachers_algorithm.c': '8F53CE87F11AC7B4538BA4CC3DB60B4850C8A273AD032BF5F2C5785CE6DE09C8',
  'longest_common_prefix.c': '4134BA430460D188DAE0BEDB72673BE99E17C128288821A9D25C75398D3F161B',
  'longest_palindromic_substring.c': '23438A498205E708778C1F19AAA32D1DD18F51181E98E71F6B84194DCB6B87DC',
  'string_rotation.c': '1092024D754671C8F7BD06F97A1D9F00FD2E7AFE7D7915902BDB6015D5A0BCDE',
  'string_periodicity.c': '9D87501E686F987F507858B42264AEEECB33F35C5AF945A65818ADF356B69C65',
  'run_length_encoding.c': 'A8E64DE7C96DF4D4D34B078D1165FA37FB7CD5C31FD902290F16CF9D50647C59',
  'string_anagram_checking.c': '56AF43F980CE24C36B67F06F5046C4751063EC27855DA5224CF0F2A0F1D8FB23',
  'isomorphic_strings.c': '4A3A9EB61B5FD878D261B8AF51CFFAD0C20D118D6D086A809B0A9ED083025940',
});

/**
 * Strips CR (0x0D) strictly when immediately followed by LF (0x0A).
 * Preserves all other bytes (spaces, tabs, lone CR, UTF-8 bytes, trailing EOF state).
 * @param {Buffer|Uint8Array|string} input
 * @returns {Buffer}
 */
export function normalizeCrlfToLfBuffer(input) {
  const buf = Buffer.isBuffer(input)
    ? input
    : typeof input === 'string'
      ? Buffer.from(input, 'utf8')
      : Buffer.from(input);

  const out = Buffer.allocUnsafe(buf.length);
  let writeIdx = 0;
  for (let i = 0; i < buf.length; i += 1) {
    if (buf[i] === 0x0d && i + 1 < buf.length && buf[i + 1] === 0x0a) {
      continue;
    }
    out[writeIdx] = buf[i];
    writeIdx += 1;
  }
  return out.subarray(0, writeIdx);
}

/**
 * Computes uppercase hex SHA-256 over CRLF-to-LF normalized bytes.
 * @param {Buffer|Uint8Array|string} input
 * @returns {string}
 */
export function computeNormalizedSha256(input) {
  const normalized = normalizeCrlfToLfBuffer(input);
  return crypto.createHash('sha256').update(normalized).digest('hex').toUpperCase();
}

/**
 * Verifies every canonical C file in `cDir` against `expectedHashes`.
 * Fails explicitly on missing files, unexpected .c files, or content/whitespace drift.
 * @param {string} cDir
 * @param {Record<string, string>} [expectedHashes]
 */
export function verifyCanonicalCDirectory(cDir, expectedHashes = BASELINE_C_LF_HASHES) {
  if (!fs.existsSync(cDir)) {
    throw new Error(`Canonical C directory missing: ${cDir}`);
  }

  const expectedFiles = Object.keys(expectedHashes).sort();
  const actualFiles = fs.readdirSync(cDir).filter((f) => f.endsWith('.c')).sort();
  const actualSet = new Set(actualFiles);
  const expectedSet = new Set(expectedFiles);

  const missingFiles = expectedFiles.filter((f) => !actualSet.has(f));
  if (missingFiles.length > 0) {
    throw new Error(`Missing canonical C file(s): ${missingFiles.join(', ')}`);
  }

  const unexpectedFiles = actualFiles.filter((f) => !expectedSet.has(f));
  if (unexpectedFiles.length > 0) {
    throw new Error(`Unexpected canonical C file(s): ${unexpectedFiles.join(', ')}`);
  }

  const verified = [];
  for (const file of expectedFiles) {
    const rawBuf = fs.readFileSync(path.join(cDir, file));
    const normalizedSha = computeNormalizedSha256(rawBuf);
    const expected = expectedHashes[file];
    if (normalizedSha !== expected) {
      throw new Error(
        `Canonical C LF-normalized hash mismatch for ${file}: ${normalizedSha} != ${expected}`
      );
    }
    verified.push({ file, sha256Lf: normalizedSha });
  }

  return {
    policy: 'strict-crlf-to-lf-vs-452e396-git-blob',
    verifiedCount: verified.length,
    verified,
  };
}
