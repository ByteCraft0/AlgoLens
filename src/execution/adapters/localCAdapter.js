/**
 * @file localCAdapter.js
 * Local browser-native ISO C99 adapter powered by YoWASP Clang + Restricted WASI Host.
 */

import { createLocalClangAdapter } from './localClangAdapter.js';

export function createLocalCAdapter(options = {}) {
  return createLocalClangAdapter({
    ...options,
    languageId: 'c',
  });
}
