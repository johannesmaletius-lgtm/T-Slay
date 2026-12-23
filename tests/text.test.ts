import { describe, expect, test } from 'vitest';
import { statusText } from '../src/ui/text';

describe('Regeltexte', () => {
  test('ohne Fundstücke gelten die Grundwerte', () => {
    expect(statusText('marked', [])).toContain('+4 Schaden');
    expect(statusText('wound', [])).toContain('2 LP');
  });
  test('Fundstücke ändern die Zahl im Text genauso wie im Kampf', () => {
    expect(statusText('marked', ['klingenoel'])).toContain('+7 Schaden');
    expect(statusText('wound', ['salzkristall'])).toContain('1 LP');
  });
});
