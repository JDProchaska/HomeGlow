import { describe, it, expect } from 'vitest';
import { fieldKind, isLinuxDesktop, keyRows, wantsKeyboard } from './onScreenKeyboard.js';

const PI = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/142.0.0.0 Safari/537.36';
const ANDROID = 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 Chrome/142.0.0.0 Mobile Safari/537.36';
const MAC = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36';

describe('when the on-screen keyboard shows', () => {
  const auto = { mode: 'auto', linux: true, pointerType: 'touch', realKeyboard: false };

  it('tells desktop Linux from devices with their own keyboard', () => {
    expect(isLinuxDesktop(PI)).toBe(true);
    expect(isLinuxDesktop(ANDROID)).toBe(false);
    expect(isLinuxDesktop(MAC)).toBe(false);
  });

  it('shows by itself only on Linux', () => {
    expect(wantsKeyboard(auto)).toBe(true);
    expect(wantsKeyboard({ ...auto, linux: false })).toBe(false);
  });

  it('counts a touchscreen reported as a mouse until a real keyboard is used', () => {
    expect(wantsKeyboard({ ...auto, pointerType: 'mouse' })).toBe(true);
    expect(wantsKeyboard({ ...auto, pointerType: 'mouse', realKeyboard: true })).toBe(false);
    expect(wantsKeyboard({ ...auto, realKeyboard: true })).toBe(true);
  });

  it('stays away from a field focused before anyone touched the screen', () => {
    expect(wantsKeyboard({ ...auto, pointerType: null })).toBe(false);
  });

  it('follows on and off everywhere', () => {
    expect(wantsKeyboard({ mode: 'on', linux: false, pointerType: null, realKeyboard: true })).toBe(true);
    expect(wantsKeyboard({ ...auto, mode: 'off' })).toBe(false);
  });
});

describe('fieldKind', () => {
  const input = (type, extra) => ({ tagName: 'INPUT', type, inputMode: '', ...extra });
  it('sorts fields by what they need', () => {
    expect(fieldKind(input('text'))).toBe('text');
    expect(fieldKind({ tagName: 'TEXTAREA' })).toBe('text');
    expect(fieldKind(input('number'))).toBe('number');
    expect(fieldKind(input('text', { inputMode: 'numeric' }))).toBe('number');
    expect(fieldKind(input('date'))).toBe('picker');
  });
  it('ignores what cannot be typed into', () => {
    expect(fieldKind(input('checkbox'))).toBe(null);
    expect(fieldKind(input('text', { readOnly: true }))).toBe(null);
    expect(fieldKind({ tagName: 'DIV' })).toBe(null);
    expect(fieldKind(null)).toBe(null);
  });
});

describe('keyRows', () => {
  it('has the accents and ñ in Spanish', () => {
    expect(keyRows('letters', 'es-MX').flat()).toContain('ñ');
    expect(keyRows('symbols', 'es').flat()).toContain('á');
    expect(keyRows('letters', 'en').flat()).not.toContain('ñ');
  });
  it('can always delete, confirm and put itself away', () => {
    for (const page of ['letters', 'symbols', 'number']) {
      expect(keyRows(page).flat()).toEqual(expect.arrayContaining(['backspace', 'enter', 'hide']));
    }
  });
});
