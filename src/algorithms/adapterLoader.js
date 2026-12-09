import { engineDemoAdapter } from './arrays/engineDemoAdapter.js';
import { bubbleSortAdapter } from './sorting/bubbleSortAdapter.js';
import { selectionSortAdapter } from './sorting/selectionSortAdapter.js';
import { insertionSortAdapter } from './sorting/insertionSortAdapter.js';
import { mergeSortAdapter } from './sorting/mergeSortAdapter.js';
import { quickSortLomutoAdapter } from './sorting/quickSortLomutoAdapter.js';
import { quickSortHoareAdapter } from './sorting/quickSortHoareAdapter.js';
import { heapSortAdapter } from './sorting/heapSortAdapter.js';
import { slidingWindows } from './slidingWindow/catalogue.js';
import { STRING_INDEX } from './strings/stringIndex.js';
import { DS_INDEX } from './dataStructures/dsIndex.js';
import { TREE_HASH_INDEX } from './trees/treeIndex.js';
import { GRAPH_INDEX } from './graphs/graphIndex.js';
import { ADVANCED_INDEX } from './advanced/advancedIndex.js';
import { loadSortingAdapterById } from './sorting/lazySortingLoader.js';
import { loadSearchingAdapterById } from './searching/lazySearchingLoader.js';
import { loadTwoPointerAdapterById } from './twoPointers/lazyTwoPointerLoader.js';

/**
 * Map of all pre-registered core adapter implementations.
 */
export const ADAPTER_REGISTRY = {
  [engineDemoAdapter.id]: engineDemoAdapter,
  [bubbleSortAdapter.id]: bubbleSortAdapter,
  [selectionSortAdapter.id]: selectionSortAdapter,
  [insertionSortAdapter.id]: insertionSortAdapter,
  [mergeSortAdapter.id]: mergeSortAdapter,
  [quickSortLomutoAdapter.id]: quickSortLomutoAdapter,
  [quickSortHoareAdapter.id]: quickSortHoareAdapter,
  [heapSortAdapter.id]: heapSortAdapter,
};

/**
 * Retrieve an adapter synchronously if pre-registered in ADAPTER_REGISTRY.
 * @param {string} id
 * @returns {import('../engine/types.js').AlgorithmAdapter|null}
 */
export function getAdapterById(id) {
  return ADAPTER_REGISTRY[id] || null;
}

/**
 * Get all available (pre-registered) adapters.
 */
export function getAvailableAdapters() {
  return Object.values(ADAPTER_REGISTRY);
}

/**
 * Dynamically load any curriculum adapter by id across all 184 entries.
 * @param {string} id
 * @returns {Promise<import('../engine/types.js').AlgorithmAdapter|null>}
 */
export async function loadAdapterById(id) {
  if (ADAPTER_REGISTRY[id]) return ADAPTER_REGISTRY[id];
  if (slidingWindows.some((entry) => entry.id === id)) {
    const { loadWindowAdapter } = await import('./slidingWindow/adapter.js');
    return loadWindowAdapter(id);
  }
  if (STRING_INDEX.some((entry) => entry.id === id)) {
    const { loadStringAdapter } = await import('./strings/adapter.js');
    return loadStringAdapter(id);
  }
  if (DS_INDEX.some((entry) => entry.id === id)) {
    const { loadDataStructureAdapter } = await import('./dataStructures/adapter.js');
    return loadDataStructureAdapter(id);
  }
  if (TREE_HASH_INDEX.some((entry) => entry.id === id)) {
    const { loadTreeOrHashAdapter } = await import('./trees/adapter.js');
    return loadTreeOrHashAdapter(id);
  }
  if (GRAPH_INDEX.some((entry) => entry.id === id)) {
    const { loadGraphAdapter } = await import('./graphs/adapter.js');
    return loadGraphAdapter(id);
  }
  if (ADVANCED_INDEX.some((entry) => entry.id === id)) {
    const { loadAdvancedAdapter } = await import('./advanced/advancedSourceAdapter.js');
    return loadAdvancedAdapter(id);
  }
  const sorting = await loadSortingAdapterById(id);
  if (sorting) return sorting;
  const searching = await loadSearchingAdapterById(id);
  if (searching) return searching;
  return loadTwoPointerAdapterById(id);
}
