import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
  getStoredSettings,
  saveStoredSettings,
  resetStoredSettings,
  getStoredProgress,
  updateTopicProgress,
  resetStoredProgress,
  getStoredActivity,
  recordStoredActivity,
  clearStoredActivity,
} from '../services/storageService.js';

describe('Storage Service & Corruption Recovery', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  describe('Settings Storage', () => {
    it('returns default settings when storage is empty', () => {
      const settings = getStoredSettings();
      expect(settings.version).toBe(1);
      expect(settings.theme).toBe('dark');
      expect(settings.playbackSpeed).toBe(1);
      expect(settings.reducedMotion).toBe(false);
    });

    it('saves and merges settings properly', () => {
      saveStoredSettings({ theme: 'light', playbackSpeed: 2 });
      const current = getStoredSettings();
      expect(current.theme).toBe('light');
      expect(current.playbackSpeed).toBe(2);
      expect(current.reducedMotion).toBe(false); // Retained default
    });

    it('recovers gracefully from corrupted JSON in localStorage', () => {
      // Capture and assert expected warning so intentional test errors do not clutter terminal
      const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
      localStorage.setItem('algolens_settings_v1', 'NOT_VALID_JSON{:::');
      const settings = getStoredSettings();
      expect(settings.theme).toBe('dark');
      expect(settings.version).toBe(1);
      expect(warnSpy).toHaveBeenCalled();
      warnSpy.mockRestore();
    });

    it('resets settings to defaults', () => {
      saveStoredSettings({ theme: 'light' });
      const reset = resetStoredSettings();
      expect(reset.theme).toBe('dark');
      expect(getStoredSettings().theme).toBe('dark');
    });
  });

  describe('Learning Progress Storage', () => {
    it('initial progress is strictly zero with empty topics map', () => {
      const progress = getStoredProgress();
      expect(progress.version).toBe(1);
      expect(Object.keys(progress.topics).length).toBe(0);
    });

    it('updates topic progress without fabricating fake completions', () => {
      updateTopicProgress('arrays', 'in_progress');
      let progress = getStoredProgress();
      expect(progress.topics.arrays.status).toBe('in_progress');

      updateTopicProgress('arrays', 'completed');
      progress = getStoredProgress();
      expect(progress.topics.arrays.status).toBe('completed');
    });

    it('recovers safely from corrupted progress data or wrong version', () => {
      localStorage.setItem('algolens_progress_v1', JSON.stringify({ version: 99, topics: 'INVALID' }));
      const progress = getStoredProgress();
      expect(progress.version).toBe(1);
      expect(Object.keys(progress.topics).length).toBe(0);
    });

    it('resets progress cleanly upon confirmation', () => {
      updateTopicProgress('sorting', 'completed');
      resetStoredProgress();
      const progress = getStoredProgress();
      expect(Object.keys(progress.topics).length).toBe(0);
    });
  });

  describe('Activity History Storage', () => {
    it('records genuine activity and avoids duplicate entries', () => {
      recordStoredActivity({ id: 'arrays', title: 'Array Demo', category: 'Fundamentals' });
      let history = getStoredActivity();
      expect(history.length).toBe(1);
      expect(history[0].id).toBe('arrays');

      // Recording same id moves it to the top without duplicating
      recordStoredActivity({ id: 'arrays', title: 'Array Demo', category: 'Fundamentals' });
      history = getStoredActivity();
      expect(history.length).toBe(1);
    });

    it('clears activity history', () => {
      recordStoredActivity({ id: 'arrays', title: 'Array Demo', category: 'Fundamentals' });
      clearStoredActivity();
      expect(getStoredActivity().length).toBe(0);
    });
  });
});
