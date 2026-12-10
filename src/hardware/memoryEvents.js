/**
 * @file memoryEvents.js
 * Deterministic educational memory & hardware event contract for AlgoLens P03.
 *
 * All addresses, sizes, and hardware counters are simulated under a documented
 * educational C-like model and NEVER represent real JavaScript, browser, or OS
 * process memory addresses.
 */

export const MEMORY_EVENT_TYPES = Object.freeze({
  ALLOCATE_BLOCK: 'ALLOCATE_BLOCK',
  RELEASE_BLOCK: 'RELEASE_BLOCK',
  READ_MEMORY: 'READ_MEMORY',
  WRITE_MEMORY: 'WRITE_MEMORY',
  ASSIGN_POINTER: 'ASSIGN_POINTER',
  UPDATE_REFERENCE: 'UPDATE_REFERENCE',
  ENTER_FUNCTION: 'ENTER_FUNCTION',
  EXIT_FUNCTION: 'EXIT_FUNCTION',
  CREATE_STACK_FRAME: 'CREATE_STACK_FRAME',
  REMOVE_STACK_FRAME: 'REMOVE_STACK_FRAME',
  UPDATE_LOCAL: 'UPDATE_LOCAL',
  CACHE_ACCESS: 'CACHE_ACCESS',
  OPERATION_COST: 'OPERATION_COST',
});

export const MEMORY_REGIONS = Object.freeze({
  DATA: 'DATA',
  HEAP: 'HEAP',
  STACK: 'STACK',
});

export const SUPPORTED_DATA_TYPES = Object.freeze({
  int32: Object.freeze({
    id: 'int32',
    label: 'int32 (4 bytes)',
    sizeBytes: 4,
    alignment: 4,
    description: '32-bit signed integer in a simplified C-like model.',
  }),
  int64: Object.freeze({
    id: 'int64',
    label: 'int64 (8 bytes)',
    sizeBytes: 8,
    alignment: 8,
    description: '64-bit integer or 64-bit address/pointer width.',
  }),
  char: Object.freeze({
    id: 'char',
    label: 'char / byte (1 byte)',
    sizeBytes: 1,
    alignment: 1,
    description: 'Single-byte character or raw byte cell.',
  }),
});

export const DEFAULT_ADDRESS_SPACE = Object.freeze({
  DATA_BASE: 0x1000,
  HEAP_BASE: 0x2000,
  HEAP_LIMIT: 0x6000,
  STACK_BASE: 0x7000,
  STACK_LIMIT: 0x8000,
  NULL_ADDRESS: 0x0000,
});

export function formatHexAddress(address, width = 4) {
  if (address === null || address === undefined || Number.isNaN(Number(address))) {
    return '0x0000';
  }
  const num = Math.max(0, Number(address) >>> 0);
  return `0x${num.toString(16).toUpperCase().padStart(width, '0')}`;
}

export function formatValueDisplay(value, format = 'dec') {
  if (value === null || value === undefined) return '—';
  if (format === 'hex' && typeof value === 'number' && Number.isFinite(value)) {
    const unsigned = value < 0 ? value >>> 0 : Math.trunc(value);
    return `0x${unsigned.toString(16).toUpperCase()}`;
  }
  return String(value);
}

/**
 * Create a validated deterministic memory/hardware simulation event.
 */
export function createMemoryEvent({
  seq = 0,
  stepIndex = 0,
  type,
  region = MEMORY_REGIONS.HEAP,
  address = null,
  blockId = null,
  label = '',
  value = null,
  sizeBytes = 0,
  metadata = null,
}) {
  if (!Object.values(MEMORY_EVENT_TYPES).includes(type)) {
    throw new Error(`Unsupported memory event type: ${String(type)}`);
  }
  return Object.freeze({
    seq,
    stepIndex,
    type,
    region,
    address: address === null || address === undefined ? null : Number(address),
    blockId: blockId || null,
    label: String(label || ''),
    value,
    sizeBytes: Number(sizeBytes) || 0,
    metadata: metadata ? Object.freeze({ ...metadata }) : null,
  });
}
