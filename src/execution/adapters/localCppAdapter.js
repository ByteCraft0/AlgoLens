/**
 * @file localCppAdapter.js
 * Local browser-native ISO C++17 adapter powered by YoWASP Clang + Restricted WASI Host.
 */

import { createLocalClangAdapter } from './localClangAdapter.js';

export function createLocalCppAdapter(options = {}) {
  return createLocalClangAdapter({
    ...options,
    languageId: 'cpp',
  });
}
