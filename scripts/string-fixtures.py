"""Generate a native consumer test for Phase 02.4 string algorithms from shared fixtures."""

import json
import sys
from pathlib import Path

root = Path(__file__).resolve().parents[1]
fixtures = json.loads((root / "libraries/contracts/fixtures.json").read_text(encoding="utf-8"))["strings"]
contracts = json.loads((root / "libraries/contracts/algorithms.json").read_text(encoding="utf-8"))["algorithms"]


def c_str_literal(value):
    return json.dumps(value, ensure_ascii=True)


def generate(language, educational=False):
    if language == "c":
        lines = [
            '#include "algolens/strings.h"',
            "#include <stdio.h>",
            "#include <stdlib.h>",
            "#include <string.h>",
            "int main(void) {",
        ]
    elif language == "cpp":
        lines = [
            '#include "algolens/strings.hpp"',
            "#include <iostream>",
            "#include <stdexcept>",
            "#include <string>",
            "#include <vector>",
            "int main() {",
        ]
    else:
        lines = [
            "" if educational else "import org.algolens.strings.StringAlgorithms;",
            "import java.util.*;",
            "public class StringFixtures {",
            "public static void main(String[] args) {",
        ]

    for entry in contracts:
        if entry["category"] != "strings":
            continue
        aid = entry["id"]
        symbol = entry["publicApi"][language]
        if language == "java":
            if educational:
                method = symbol.split("#")[1]
                symbol = method[:1].upper() + method[1:] + "." + method
            else:
                symbol = symbol.replace("org.algolens.strings.StringAlgorithms#", "StringAlgorithms.")

        for case in fixtures[aid]["valid"] + fixtures[aid]["invalid"]:
            label = f"{aid}/{case['name']}"
            is_valid = "expected" in case
            args = case["args"]
            lines.append("    {")

            if aid == "longest-common-prefix":
                arr = args[0]
                if language == "c":
                    if arr:
                        lits = ", ".join(c_str_literal(s) for s in arr)
                        lines.append(f"        const char *inputs[] = {{{lits}}};")
                        call_args = f"inputs, {len(arr)}, &result"
                    else:
                        call_args = "NULL, 0, &result"
                elif language == "cpp":
                    lits = ", ".join(c_str_literal(s) for s in arr)
                    call_args = f"std::vector<std::string>{{{lits}}}"
                else:
                    lits = ", ".join(c_str_literal(s) for s in arr)
                    call_args = f"new String[]{{{lits}}}"
            else:
                if language == "c":
                    c_parts = []
                    for a in args:
                        c_parts.append(f"{c_str_literal(a)}, {len(a)}")
                    call_args = ", ".join(c_parts) + ", &result"
                elif language == "cpp":
                    call_args = ", ".join(f"std::string({c_str_literal(a)})" for a in args)
                else:
                    call_args = ", ".join(c_str_literal(a) for a in args)

            if not is_valid:
                call = f"{symbol}({call_args})"
                if language == "c":
                    if aid in ("manachers-algorithm", "longest-palindromic-substring"):
                        lines.append("        algolens_palindrome_result_t result;")
                    elif aid == "longest-common-prefix":
                        lines.append("        algolens_string_result_t result;")
                    elif aid == "string-periodicity":
                        lines.append("        algolens_periodicity_result_t result;")
                    elif aid == "run-length-encoding":
                        lines.append("        algolens_rle_result_t result;")
                    elif aid in ("string-rotation", "string-anagram-checking", "isomorphic-strings"):
                        lines.append("        int result = 0;")
                    else:
                        lines.append("        algolens_int_array_t result;")
                    lines.append(f'        if ({call} != ALGOLENS_ERR_INVALID_DOMAIN) {{ fprintf(stderr, "{label}\\n"); return 1; }}')
                elif language == "cpp":
                    lines.append(f'        try {{ {call}; std::cerr << "{label}\\n"; return 1; }} catch (const std::invalid_argument&) {{}}')
                else:
                    lines.append(f'        try {{ {call}; throw new AssertionError("{label}"); }} catch (IllegalArgumentException expected) {{}}')
                lines.append("    }")
                continue

            expected = case["expected"]
            if language == "c":
                if aid in ("manachers-algorithm", "longest-palindromic-substring"):
                    lines.append("        algolens_palindrome_result_t result;")
                    lines.append(f"        algolens_status_t st = {symbol}({call_args});")
                    exp_found = 1 if expected["length"] > 0 else 0
                    lines.append(
                        f'        if (st != ALGOLENS_OK || result.found != {exp_found} || result.start != {expected["start"]} || result.end != {expected["end"]} || result.length != {expected["length"]}) {{ fprintf(stderr, "{label}\\n"); return 1; }}'
                    )
                elif aid == "longest-common-prefix":
                    lines.append("        algolens_string_result_t result;")
                    lines.append(f"        algolens_status_t st = {symbol}({call_args});")
                    lines.append(
                        f'        if (st != ALGOLENS_OK || result.len != {len(expected)} || strcmp(result.data, {c_str_literal(expected)}) != 0) {{ fprintf(stderr, "{label}\\n"); return 1; }}'
                    )
                    lines.append("        free(result.data);")
                elif aid == "string-periodicity":
                    lines.append("        algolens_periodicity_result_t result;")
                    lines.append(f"        algolens_status_t st = {symbol}({call_args});")
                    ep = 1 if expected["isPeriodic"] else 0
                    lines.append(
                        f'        if (st != ALGOLENS_OK || result.is_periodic != {ep} || result.period != {expected["period"]} || result.repetitions != {expected["repetitions"]} || strcmp(result.unit, {c_str_literal(expected["unit"])}) != 0) {{ fprintf(stderr, "{label}\\n"); return 1; }}'
                    )
                    lines.append("        free(result.unit);")
                elif aid == "run-length-encoding":
                    lines.append("        algolens_rle_result_t result;")
                    lines.append(f"        algolens_status_t st = {symbol}({call_args});")
                    checks = ["st == ALGOLENS_OK", f"result.count == {len(expected)}"]
                    for idx, run in enumerate(expected):
                        checks.append(f"result.runs[{idx}].ch == (char){ord(run['char'])}")
                        checks.append(f"result.runs[{idx}].count == {run['count']}")
                    lines.append(f'        if (!({" && ".join(checks)})) {{ fprintf(stderr, "{label}\\n"); return 1; }}')
                    lines.append("        free(result.runs);")
                elif aid in ("string-rotation", "string-anagram-checking", "isomorphic-strings"):
                    lines.append("        int result = 0;")
                    lines.append(f"        algolens_status_t st = {symbol}({call_args});")
                    ev = 1 if expected else 0
                    lines.append(f'        if (st != ALGOLENS_OK || result != {ev}) {{ fprintf(stderr, "{label}\\n"); return 1; }}')
                else:
                    lines.append("        algolens_int_array_t result;")
                    lines.append(f"        algolens_status_t st = {symbol}({call_args});")
                    checks = ["st == ALGOLENS_OK", f"result.len == {len(expected)}"]
                    for idx, val in enumerate(expected):
                        checks.append(f"result.data[{idx}] == {val}")
                    lines.append(f'        if (!({" && ".join(checks)})) {{ fprintf(stderr, "{label}\\n"); return 1; }}')
                    lines.append("        free(result.data);")
            elif language == "cpp":
                lines.append(f"        auto result = {symbol}({call_args});")
                if aid in ("manachers-algorithm", "longest-palindromic-substring"):
                    checks = [
                        f"result.start == {expected['start']}",
                        f"result.end == {expected['end']}",
                        f"result.length == {expected['length']}",
                        f"result.substring == {c_str_literal(expected['substring'])}",
                    ]
                elif aid == "longest-common-prefix":
                    checks = [f"result == {c_str_literal(expected)}"]
                elif aid == "string-periodicity":
                    ep = "true" if expected["isPeriodic"] else "false"
                    checks = [
                        f"result.is_periodic == {ep}",
                        f"result.period == {expected['period']}",
                        f"result.repetitions == {expected['repetitions']}",
                        f"result.unit == {c_str_literal(expected['unit'])}",
                    ]
                elif aid == "run-length-encoding":
                    checks = [f"result.size() == {len(expected)}"]
                    for idx, run in enumerate(expected):
                        checks.append(f"result[{idx}].ch == static_cast<char>({ord(run['char'])})")
                        checks.append(f"result[{idx}].count == {run['count']}")
                elif aid in ("string-rotation", "string-anagram-checking", "isomorphic-strings"):
                    ev = "true" if expected else "false"
                    checks = [f"result == {ev}"]
                else:
                    checks = [f"result.size() == {len(expected)}"]
                    for idx, val in enumerate(expected):
                        checks.append(f"result[{idx}] == {val}")
                lines.append(f'        if (!({" && ".join(checks)})) {{ std::cerr << "{label}\\n"; return 1; }}')
            else:
                lines.append(f"        var result = {symbol}({call_args});")
                if aid in ("manachers-algorithm", "longest-palindromic-substring"):
                    checks = [
                        f"result.start() == {expected['start']}",
                        f"result.end() == {expected['end']}",
                        f"result.length() == {expected['length']}",
                        f"result.substring().equals({c_str_literal(expected['substring'])})",
                    ]
                elif aid == "longest-common-prefix":
                    checks = [f"result.equals({c_str_literal(expected)})"]
                elif aid == "string-periodicity":
                    ep = "true" if expected["isPeriodic"] else "false"
                    checks = [
                        f"result.isPeriodic() == {ep}",
                        f"result.period() == {expected['period']}",
                        f"result.repetitions() == {expected['repetitions']}",
                        f"result.unit().equals({c_str_literal(expected['unit'])})",
                    ]
                elif aid == "run-length-encoding":
                    checks = [f"result.size() == {len(expected)}"]
                    for idx, run in enumerate(expected):
                        checks.append(f"result.get({idx}).ch() == (char){ord(run['char'])}")
                        checks.append(f"result.get({idx}).count() == {run['count']}")
                elif aid in ("string-rotation", "string-anagram-checking", "isomorphic-strings"):
                    ev = "true" if expected else "false"
                    checks = [f"result == {ev}"]
                else:
                    checks = [f"result.size() == {len(expected)}"]
                    for idx, val in enumerate(expected):
                        checks.append(f"result.get({idx}) == {val}")
                lines.append(f'        if (!({" && ".join(checks)})) {{ throw new AssertionError("{label}"); }}')

            lines.append("    }")

    if language == "java":
        body = "\n".join(lines[4:]).split("    {\n")[1:]
        lines = lines[:4] + [f"    test{i}();" for i in range(len(body))] + ["}"]
        for i, block in enumerate(body):
            lines.extend([f"static void test{i}() {{", block.rstrip()[:-1], "}"])
        lines.append("}")
    else:
        lines.extend(["    return 0;", "}"])
    return "\n".join(lines) + "\n"


if __name__ == "__main__":
    Path(sys.argv[2]).write_text(generate(sys.argv[1], "--educational" in sys.argv), encoding="utf-8")
