/**
 * @file limits.js
 * Immutable execution bounds and security policy constants for P07 Code Studio.
 * User programs cannot modify or disable these limits.
 */

export const CODE_STUDIO_LIMITS = Object.freeze({
  MAX_SOURCE_LENGTH: 12000,
  MAX_INPUT_SIZE: 2000,
  MAX_INSTRUCTIONS: 5000,
  MAX_RECURSION_DEPTH: 48,
  MAX_ARRAY_SIZE: 256,
  MAX_STRING_SIZE: 1024,
  MAX_OUTPUT_LINES: 200,
  MAX_TRACE_EVENTS: 5000,
  WALL_CLOCK_TIMEOUT_MS: 3000,
});

export const FORBIDDEN_IDENTIFIERS = new Set([
  'window',
  'document',
  'globalThis',
  'self',
  'top',
  'parent',
  'frames',
  'eval',
  'Function',
  'fetch',
  'XMLHttpRequest',
  'WebSocket',
  'localStorage',
  'sessionStorage',
  'indexedDB',
  'cookie',
  'navigator',
  'location',
  'history',
  'importScripts',
  'Worker',
  'SharedWorker',
  'ServiceWorker',
  'process',
  'require',
  'module',
  'exports',
  '__proto__',
  'prototype',
  'constructor',
  'Proxy',
  'Reflect',
  'Symbol',
]);

export const FORBIDDEN_KEYWORDS = new Set([
  'class',
  'extends',
  'import',
  'export',
  'async',
  'await',
  'yield',
  'try',
  'catch',
  'finally',
  'throw',
  'new',
  'this',
  'super',
  'with',
  'delete',
  'typeof',
  'instanceof',
  'in',
  'switch',
  'case',
  'default',
  'do',
  'debugger',
]);

export const TRACE_CONTRACT_VERSION = '1.0.0';
