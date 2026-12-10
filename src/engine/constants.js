/**
 * @file constants.js
 * Lightweight playback constants decoupled from the full VisualizationEngine runtime.
 */

export const PlaybackSpeed = Object.freeze({
  QUARTER: 0.25,
  HALF: 0.5,
  NORMAL: 1,
  ONE_AND_HALF: 1.5,
  DOUBLE: 2,
  QUAD: 4,
});

export const ALLOWED_SPEEDS = Object.freeze([0.25, 0.5, 1, 1.5, 2, 4]);
