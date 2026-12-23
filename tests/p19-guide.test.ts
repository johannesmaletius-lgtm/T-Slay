import { describe, expect, test } from 'vitest';
import { wantsGuide } from '../src/ui/meta';

describe('Wann sich Rovan vor einem Run vorstellt', () => {
  test('vor dem allerersten Run', () => expect(wantsGuide({ tutorialDone: false })).toBe(true));
  test('auch bei allen, die vor der Einführung schon gespielt haben', () => expect(wantsGuide({ tutorialDone: true })).toBe(true));
  test('danach nicht mehr, ob geübt oder abgelehnt', () => expect(wantsGuide({ tutorialDone: true, guided: true })).toBe(false));
  test('wer neu ist und direkt losgeht, wird beim nächsten Mal wieder gefragt', () => expect(wantsGuide({ tutorialDone: false, guided: true })).toBe(true));
});
