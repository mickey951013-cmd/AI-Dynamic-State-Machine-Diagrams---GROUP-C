
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  openReferenceWindow,
  loadReferenceWindow,
  isReferenceWindow,
} from '../src/editor/referenceWindow';
import type { StateMachineDocument } from '../src/types/graph';

const doc: StateMachineDocument = {
  schemaVersion: '1.0',
  layoutApplied: true,
  nodes: [],
  edges: [],
  regions: [],
};

const id = 'test-reference-id';
const key = `state-machine-reference:${id}`;

let storage: Map<string, string>;
let openWindow: ReturnType<typeof vi.fn>;

beforeEach(() => {
  storage = new Map<string, string>();
  openWindow = vi.fn(() => ({}));

  vi.stubGlobal('sessionStorage', {
    setItem: (key: string, value: string) => storage.set(key, value),
    getItem: (key: string) => storage.get(key) ?? null,
    removeItem: (key: string) => storage.delete(key),
  });

  vi.stubGlobal('crypto', {
    randomUUID: () => id,
  });

  vi.stubGlobal('window', {
    location: {
      href: 'http://localhost:5173/',
      search: '',
    },
    open: openWindow,
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('Reference Window', () => {
  it('opens a new reference window', () => {
    expect(openReferenceWindow(doc)).toBe(true);

    expect(openWindow).toHaveBeenCalledWith(
      `http://localhost:5173/?reference=${id}`,
      '_blank',
      'popup,width=1000,height=700',
    );
  });

  it('stores document data before opening the window', () => {
    openWindow.mockImplementation(() => {
      expect(storage.get(key)).toBe(JSON.stringify(doc));
      return {};
    });

    expect(openReferenceWindow(doc)).toBe(true);
  });

  it('removes temporary data from the parent window', () => {
    openReferenceWindow(doc);
    expect(storage.has(key)).toBe(false);
  });

  it('returns false when the popup is blocked', () => {
    openWindow.mockReturnValue(null);

    expect(openReferenceWindow(doc)).toBe(false);
    expect(storage.has(key)).toBe(false);
  });

  it('loads reference document data', () => {
    window.location.search = `?reference=${id}`;
    storage.set(key, JSON.stringify(doc));

    expect(loadReferenceWindow()).toBe(JSON.stringify(doc));
  });

  it('returns null when reference data is missing', () => {
    window.location.search = `?reference=${id}`;

    expect(loadReferenceWindow()).toBeNull();
  });

  it('returns null when no reference ID exists', () => {
    expect(loadReferenceWindow()).toBeNull();
  });

  it('identifies a reference window', () => {
    window.location.search = `?reference=${id}`;

    expect(isReferenceWindow()).toBe(true);
  });

  it('identifies a normal window', () => {
    expect(isReferenceWindow()).toBe(false);
  });

  it('cleans up temporary data when opening fails', () => {
    openWindow.mockImplementation(() => {
      throw new Error('Window error');
    });

    expect(() => openReferenceWindow(doc)).toThrow('Window error');
    expect(storage.has(key)).toBe(false);
  });
});
