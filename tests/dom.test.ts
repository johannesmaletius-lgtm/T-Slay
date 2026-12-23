import { describe, expect, test } from 'vitest';
import { attrValue } from '../src/ui/dom';

describe('Attribute im DOM-Helfer', () => {
  test('aria-Werte werden als Text geschrieben, auch false', () => {
    expect(attrValue('aria-checked', true)).toBe('true');
    expect(attrValue('aria-checked', false)).toBe('false');
  });
  test('normale Schalter erscheinen leer oder gar nicht', () => {
    expect(attrValue('disabled', true)).toBe('');
    expect(attrValue('disabled', false)).toBeNull();
    expect(attrValue('title', undefined)).toBeNull();
  });
});
