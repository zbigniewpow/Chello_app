import { afterEach, expect, it, vi } from 'vitest';
import { graWzor, grajTeraz } from '../dzwiek/audio';
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });
it('mikrofon nie ocenia, dopóki gra efekt', () => {
  vi.useFakeTimers({ toFake: ['performance'] });
  vi.stubGlobal('window', { AudioContext: class { state = 'running'; currentTime = 0; } });
  expect(graWzor()).toBe(false);
  grajTeraz(() => 1.8); expect(graWzor()).toBe(true);
  grajTeraz(() => 0.1); vi.advanceTimersByTime(1750); expect(graWzor()).toBe(true); // krótszy efekt nie skraca pauzy
  vi.advanceTimersByTime(200); expect(graWzor()).toBe(false);
});
