import { slidingWindows } from '../algorithms/slidingWindow/catalogue.js';
import { lessons as slidingWindowLessons } from '../algorithms/slidingWindow/lessons.js';
import { STRING_INDEX } from '../algorithms/strings/stringIndex.js';
import { DS_INDEX } from '../algorithms/dataStructures/dsIndex.js';
import { TREE_HASH_INDEX } from '../algorithms/trees/treeIndex.js';
import { GRAPH_INDEX } from '../algorithms/graphs/graphIndex.js';
import { ADVANCED_INDEX } from '../algorithms/advanced/advancedIndex.js';
import { SORTING_CATALOGUE } from '../algorithms/sorting/sortingCatalogue.js';
import { SEARCHING_INDEX } from '../algorithms/searching/searchingIndex.js';
import { TWO_POINTER_INDEX } from '../algorithms/twoPointers/twoPointerIndex.js';

export { getCurriculumSummary, CURRICULUM_COUNTS } from './curriculumSummary.js';

/**
 * Returns all 184 verified curriculum entries across all 10 learning hubs
 * with normalized metadata, routes, and complexity strings where available in the registry.
 */
export function getAllCurriculumEntries() {
  const entries = [];

  for (const e of SORTING_CATALOGUE) {
    entries.push({
      id: e.id,
      name: e.name,
      familyKey: 'sorting',
      familyLabel: 'Sorting',
      subCategory: e.primaryCategory,
      tags: e.categoryTags || [],
      path: `/workspace/sorting/${e.slug}`,
      description: e.description,
      timeComplexity: e.complexity?.average || null,
      spaceComplexity: e.complexity?.space || null,
    });
  }

  for (const e of SEARCHING_INDEX) {
    entries.push({
      id: e.id,
      name: e.name,
      familyKey: 'searching',
      familyLabel: 'Searching',
      subCategory: e.primaryCategory,
      tags: e.categoryTags || [],
      path: `/workspace/searching/${e.slug}`,
      description: e.description,
      timeComplexity: null,
      spaceComplexity: null,
    });
  }

  for (const e of TWO_POINTER_INDEX) {
    entries.push({
      id: e.id,
      name: e.name,
      familyKey: 'twoPointers',
      familyLabel: 'Two Pointers',
      subCategory: e.primaryCategory,
      tags: e.categoryTags || [],
      path: `/workspace/two-pointers/${e.slug}`,
      description: e.description,
      timeComplexity: null,
      spaceComplexity: null,
    });
  }

  for (const e of slidingWindows) {
    const lesson = slidingWindowLessons[e.id];
    entries.push({
      id: e.id,
      name: e.name,
      familyKey: 'slidingWindow',
      familyLabel: 'Sliding Window',
      subCategory: e.technique,
      tags: [e.technique],
      path: `/workspace/sliding-window/${e.id}`,
      description: lesson?.problem || `${e.technique} sliding window technique.`,
      timeComplexity: null,
      spaceComplexity: lesson?.auxiliary || null,
    });
  }

  for (const e of STRING_INDEX) {
    entries.push({
      id: e.id,
      name: e.name,
      familyKey: 'strings',
      familyLabel: 'Strings',
      subCategory: e.category,
      tags: [e.technique],
      path: `/workspace/strings/${e.slug}`,
      description: e.description,
      timeComplexity: null,
      spaceComplexity: null,
    });
  }

  for (const e of DS_INDEX) {
    entries.push({
      id: e.id,
      name: e.name,
      familyKey: 'dataStructures',
      familyLabel: 'Linked Structures',
      subCategory: e.category,
      tags: [e.group],
      path: `/workspace/data-structures/${e.slug}`,
      description: e.description,
      timeComplexity: null,
      spaceComplexity: null,
    });
  }

  for (const e of TREE_HASH_INDEX) {
    const isHash = e.group === 'hashing';
    entries.push({
      id: e.id,
      name: e.name,
      familyKey: isHash ? 'hashing' : 'trees',
      familyLabel: isHash ? 'Hashing' : 'Trees',
      subCategory: e.category,
      tags: e.supportedOperations || [],
      path: `${isHash ? '/workspace/hashing' : '/workspace/trees'}/${e.slug}`,
      description: e.description,
      timeComplexity: e.timeComplexity || null,
      spaceComplexity: e.spaceComplexity || null,
    });
  }

  for (const e of GRAPH_INDEX) {
    entries.push({
      id: e.id,
      name: e.name,
      familyKey: 'graphs',
      familyLabel: 'Graphs',
      subCategory: e.category,
      tags: [e.category],
      path: `/workspace/graphs/${e.slug}`,
      description: e.description,
      timeComplexity: e.timeComplexity || null,
      spaceComplexity: e.spaceComplexity || null,
    });
  }

  for (const e of ADVANCED_INDEX) {
    entries.push({
      id: e.id,
      name: e.name,
      familyKey: 'advanced',
      familyLabel: 'Advanced Algorithms',
      subCategory: e.category,
      tags: [e.group],
      path: `/workspace/advanced/${e.slug}`,
      description: e.description,
      timeComplexity: e.timeComplexity || null,
      spaceComplexity: e.spaceComplexity || null,
    });
  }

  return entries;
}
