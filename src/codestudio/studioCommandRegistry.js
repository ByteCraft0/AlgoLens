/**
 * @file studioCommandRegistry.js
 * Lightweight bridge allowing CodeStudioPage to register active Studio commands
 * with the global SearchModal / Command Palette (Ctrl+K / Cmd+K) without creating
 * a competing global command system.
 */

let currentStudioCommands = [];
const listeners = new Set();

export function registerStudioCommands(commands) {
  currentStudioCommands = Array.isArray(commands) ? commands : [];
  for (const fn of listeners) {
    try {
      fn(currentStudioCommands);
    } catch {
      // Ignore subscriber errors
    }
  }
}

export function clearStudioCommands() {
  registerStudioCommands([]);
}

export function getStudioCommands() {
  return currentStudioCommands;
}

export function subscribeStudioCommands(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
