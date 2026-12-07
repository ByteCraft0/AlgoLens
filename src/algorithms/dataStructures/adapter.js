/**
 * @file adapter.js
 * Lazy-loaded source adapter for Phase 03 Data Structures.
 * Uses Vite import.meta.glob with ?raw so the 125 native sources stay out of the main bundle.
 */

import { getDataStructureById } from './catalogue.js';

const cSources = import.meta.glob('../../../implementations/c/*.c', { query: '?raw', import: 'default' });
const cppSources = import.meta.glob('../../../implementations/cpp/*.cpp', { query: '?raw', import: 'default' });
const pySources = import.meta.glob('../../../implementations/python/*.py', { query: '?raw', import: 'default' });
const jsSources = import.meta.glob('../../../implementations/javascript/*.js', { query: '?raw', import: 'default' });
const javaSources = import.meta.glob('../../../implementations/java/*.java', { query: '?raw', import: 'default' });

const adapterCache = new Map();

export function getCachedDataStructureAdapter(id) {
  return adapterCache.get(id) || null;
}

export async function loadDataStructureAdapter(id) {
  if (adapterCache.has(id)) return adapterCache.get(id);
  const meta = getDataStructureById(id);
  if (!meta) return null;

  const [c, cpp, python, javascript, java] = await Promise.all([
    cSources[`../../../implementations/c/${meta.stem}.c`]?.() ?? Promise.resolve(''),
    cppSources[`../../../implementations/cpp/${meta.stem}.cpp`]?.() ?? Promise.resolve(''),
    pySources[`../../../implementations/python/${meta.stem}.py`]?.() ?? Promise.resolve(''),
    jsSources[`../../../implementations/javascript/${meta.stem}.js`]?.() ?? Promise.resolve(''),
    javaSources[`../../../implementations/java/${meta.javaClass}.java`]?.() ?? Promise.resolve(''),
  ]);

  const adapter = {
    id: meta.id,
    name: meta.name,
    category: meta.category,
    meta,
    code: { c, cpp, python, javascript, java },
  };
  adapterCache.set(id, adapter);
  return adapter;
}
