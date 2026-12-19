import { describe, expect, it } from 'vitest';
import { projectTitle } from './projectTitle';

describe('editor display titles', () => {
  const createdAt = '2026-04-27T12:00:00';

  it('cleans upload names', () => {
    expect(projectTitle({ title: 'copy_COOKING_DEMO.mp4', createdAt })).toBe('Cooking demo');
  });

  it.each(['', 'Untitled video', 'copy_IMG_4993.mp4', 'SnapInsta.to_123456789123.mp4', '507f1f77bcf86cd799439011'])(
    'replaces an unusable title (%s) with its creation date', (title) => {
      expect(projectTitle({ title, createdAt })).toBe('Video from Apr 27');
    }
  );

  it('does not show an ID or placeholder when the date is unavailable', () => {
    expect(projectTitle({ title: 'Untitled video', createdAt: '' })).toBe('Video edit');
  });
});
