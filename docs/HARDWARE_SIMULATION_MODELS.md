# AlgoLens Hardware Simulation Models & Semantics

## 1. Simulated Address Space & Data Types

- **Address Space:** `DATA` (`0x1000+`), `HEAP` (`0x2000–0x6000`), `STACK` (`0x7000–0x8000`), `NULL` (`0x0000`).
- **Supported Element Types:** `int32` (4 B, 4-byte aligned), `int64` (8 B, 8-byte aligned), `char` (1 B, 1-byte aligned).
- **Array Addressing:** `address = baseAddress + index * elementSize`.

## 2. Cache Configuration & Policies

- **Geometries:** Power-of-2 capacity (`16`–`16,384 B`), power-of-2 line size (`4 B`–capacity), power-of-2 associativity (`1` = Direct-Mapped, `2`/`4` = Set-Associative, `numLines` = Fully Associative).
- **Replacement Policies:** `LRU` (Least Recently Used) and `FIFO` (First-In First-Out).
- **Write Policy:** Simplified educational **Write-Back + Write-Allocate** (misses allocate a line; writes mark the line dirty without modeling write-back bus stalls).
- **Invalid Configurations:** Rejected cleanly by `validateCacheConfig()` with an educational error message.

## 3. Profiling Model Distinction

- **Operation-Count Profiling:** Measures simulated reads, writes, and recursion/step costs deterministically.
- **Browser Trace Time:** Reported separately in `HardwareTelemetryStrip` when measured, never mixed into flame-graph operation costs or fabricated as nanosecond hardware cycles.
