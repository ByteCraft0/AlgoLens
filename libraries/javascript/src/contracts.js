import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const VERSION = '1.5.0';
export const MAX_COUNTING_RANGE = 10000;
export const MAX_PIGEONHOLE_RANGE = 10000;

export class AlgoLensError extends Error {
  constructor(message, code = 'ALGOLENS_INVALID_INPUT') {
    super(message);
    this.name = 'AlgoLensError';
    this.code = code;
  }
}

export function loadAlgorithmContracts() {
  const here = path.dirname(fileURLToPath(import.meta.url));
  const contractsPath = path.resolve(here, '..', '..', 'contracts', 'algorithms.json');
  return JSON.parse(fs.readFileSync(contractsPath, 'utf8'));
}

export function assertIntArray(arr, name = 'arr') {
  if (!Array.isArray(arr)) {
    throw new AlgoLensError(`${name} must be an Array of safe integers`, 'ALGOLENS_TYPE_ERROR');
  }
  for (let i = 0; i < arr.length; i++) {
    if (!Number.isSafeInteger(arr[i])) {
      throw new AlgoLensError(`${name}[${i}] must be a safe integer`, 'ALGOLENS_TYPE_ERROR');
    }
  }
}

export function assertArrayContainer(arr, name = 'arr') {
  if (!Array.isArray(arr)) {
    throw new AlgoLensError(`${name} must be an Array of safe integers`, 'ALGOLENS_TYPE_ERROR');
  }
}

export function assertSafeInt(value, name = 'target') {
  if (!Number.isSafeInteger(value)) {
    throw new AlgoLensError(`${name} must be a safe integer`, 'ALGOLENS_TYPE_ERROR');
  }
}

export function assertNonNegativeInts(arr, name = 'arr') {
  for (let i = 0; i < arr.length; i++) {
    if (arr[i] < 0) {
      throw new AlgoLensError(`${name} requires non-negative integers (got ${arr[i]})`, 'ALGOLENS_INVALID_DOMAIN');
    }
  }
}

export function assertRangeLimit(arr, maxRange, algoName) {
  if (arr.length <= 1) return;
  let minVal = arr[0];
  let maxVal = arr[0];
  for (let i = 1; i < arr.length; i++) {
    if (arr[i] < minVal) minVal = arr[i];
    if (arr[i] > maxVal) maxVal = arr[i];
  }
  const span = maxVal - minVal + 1;
  if (span > maxRange) {
    throw new AlgoLensError(
      `${algoName} value range ${span} exceeds safe library limit ${maxRange}`,
      'ALGOLENS_INVALID_DOMAIN'
    );
  }
}

export function assertPowerOfTwo(n, algoName) {
  if (n > 1 && (n & (n - 1)) !== 0) {
    throw new AlgoLensError(`${algoName} requires power-of-two length (got ${n})`, 'ALGOLENS_INVALID_DOMAIN');
  }
}

export function assertDnfDomain(arr) {
  for (let i = 0; i < arr.length; i++) {
    if (arr[i] !== 0 && arr[i] !== 1 && arr[i] !== 2) {
      throw new AlgoLensError(`dutchNationalFlag requires values in {0, 1, 2} (got ${arr[i]})`, 'ALGOLENS_INVALID_DOMAIN');
    }
  }
}

export function assertRectangularMatrix(matrix) {
  if (!Array.isArray(matrix)) {
    throw new AlgoLensError('matrix must be a 2D Array of safe integers', 'ALGOLENS_TYPE_ERROR');
  }
  if (matrix.length === 0) return;
  const cols = Array.isArray(matrix[0]) ? matrix[0].length : -1;
  if (cols < 0) {
    throw new AlgoLensError('matrix rows must be Arrays', 'ALGOLENS_TYPE_ERROR');
  }
  for (let r = 0; r < matrix.length; r++) {
    assertIntArray(matrix[r], `matrix[${r}]`);
    if (matrix[r].length !== cols) {
      throw new AlgoLensError('matrix rows must have uniform length', 'ALGOLENS_INVALID_DOMAIN');
    }
  }
}
