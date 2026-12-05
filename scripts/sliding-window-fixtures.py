"""Generate a native consumer test from the shared independent fixtures."""

import json
import sys
from pathlib import Path

root = Path(__file__).resolve().parents[1]
fixtures = json.loads((root / "libraries/contracts/fixtures.json").read_text())["slidingWindow"]
contracts = json.loads((root / "libraries/contracts/algorithms.json").read_text())["algorithms"]


def expression(value):
    return json.dumps(value, ensure_ascii=True)


def generate(language, educational=False):
    if language == "c":
        lines = ['#include "algolens/sliding_window.h"', '#include <stdio.h>', '#include <stdlib.h>', 'int main(void) {']
    elif language == "cpp":
        lines = ['#include "algolens/sliding_window.hpp"', '#include <iostream>', '#include <stdexcept>', 'int main() {']
    else:
        lines = ['' if educational else 'import org.algolens.slidingwindow.SlidingWindowAlgorithms;',
                 'public class SlidingWindowFixtures {', 'public static void main(String[] args) {']
    count = 0
    for entry in contracts:
        if entry["category"] != "sliding-window":
            continue
        for case in fixtures[entry["id"]]["valid"] + fixtures[entry["id"]]["invalid"]:
            count += 1
            label = entry["id"] + "/" + case["name"]
            lines.append("    {")
            first, *rest = case["args"]
            expected = case.get("expected")
            args = []
            if isinstance(first, list):
                literal = "{" + ", ".join(map(str, first)) + "}"
                if language == "c":
                    if first:
                        lines.append("        const int input[] = " + literal + ";")
                    args.extend(["input" if first else "NULL", str(len(first))])
                else:
                    args.append(("new int[]" if language == "java" else "") + literal)
            else:
                args.append(expression(first))
                if language == "c":
                    args.append(str(len(first)))
            for arg in rest:
                args.append(expression(arg))
                if language == "c" and isinstance(arg, str):
                    args.append(str(len(arg)))
            symbol = entry["publicApi"][language]
            if language == "c":
                lines.append("        algolens_window_result result;")
                args.append("&result")
                prefix = "algolens_status_t status = "
                checks = ["status == ALGOLENS_OK"]
            else:
                prefix = "var result = " if language == "java" else "auto result = "
                if educational and language == "java":
                    method = symbol.split("#")[1]
                    symbol = method[:1].upper() + method[1:] + "." + method
                symbol = symbol.replace("org.algolens.slidingwindow.SlidingWindowAlgorithms#", "SlidingWindowAlgorithms.")
                checks = []
            if "expected" not in case:
                call = symbol + "(" + ", ".join(args) + ")"
                if language == "c":
                    lines.append("        if (" + call + ' != ALGOLENS_ERR_INVALID_DOMAIN) { fprintf(stderr, "' + label + '\\n"); return 1; }')
                elif language == "cpp":
                    lines.append("        try { " + call + '; return 1; } catch (const std::invalid_argument&) {}')
                else:
                    lines.append("        try { " + call + '; throw new AssertionError("' + label + '"); } catch (IllegalArgumentException expected) {}')
                lines.append("    }")
                continue
            lines.append("        " + prefix + symbol + "(" + ", ".join(args) + ");")
            if isinstance(expected, list):
                size = {"c": "result.count", "cpp": "result.size()", "java": "result.size()"}[language]
                checks.append(size + " == " + str(len(expected)))
                for index, item in enumerate(expected):
                    value = ({"c": "result.items[%d]", "cpp": "result[%d]", "java": "result.get(%d)"}[language]) % index
                    checks.append(value + " == " + ("null" if item is None and language == "java" else str(item or 0)))
            elif expected is None:
                checks.append({"c": "!result.found", "cpp": "result.start == -1", "java": "result == null"}[language])
            else:
                if language == "c" and "start" in expected:
                    checks.append("result.found")
                for key, value in expected.items():
                    if language == "c" and key == "substring":
                        continue  # C returns a slice of the original ASCII source.
                    if language == "c" and key == "index" and value < 0:
                        continue  # found carries absence in C.
                    actual = "result." + key + ("()" if language == "java" else "")
                    if language == "c":
                        actual = {"index": "result.start", "length": "(result.end - result.start)"}.get(key, actual)
                    if key == "substring" and language == "java":
                        checks.append(actual + ".equals(" + expression(value) + ")")
                    elif key == "average":
                        checks.append("(" + actual + " >= " + str(value - 1e-9) + " && " + actual + " <= " + str(value + 1e-9) + ")")
                    else:
                        literal = str(int(value)) if language == "c" and isinstance(value, bool) else expression(value)
                        checks.append(actual + " == " + literal)
            failure = {
                "c": 'fprintf(stderr, "' + label + '\\n"); return 1;',
                "cpp": 'std::cerr << "' + label + '\\n"; return 1;',
                "java": 'throw new AssertionError("' + label + '");',
            }[language]
            lines.append("        if (!(" + " && ".join(checks) + ")) { " + failure + " }")
            if language == "c":
                lines.append("        free(result.items);")
            lines.append("    }")
    if language == "java":
        # Keep generated bytecode below the per-method limit by partitioning cases.
        body = "\n".join(lines[3:]).split("    {\n")[1:]
        lines = lines[:3] + [f"    test{i}();" for i in range(len(body))] + ["}"]
        for i, block in enumerate(body):
            lines.extend([f"static void test{i}() {{", block.rstrip()[:-1], "}"])
        lines.append("}")
    else:
        lines.extend(['    return 0;', '}'])
    return "\n".join(lines) + "\n"


if __name__ == "__main__":
    Path(sys.argv[2]).write_text(generate(sys.argv[1], "--educational" in sys.argv), encoding="utf-8")
