/// <reference types="node" />
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const FORBIDDEN = [
  /from ['"]react['"]/,
  /from ['"]react-native['"]/,
  /from ['"]expo['"]/,
  /from ['"]expo-/,
  /from ['"]react-native-/,
];

function walk(dir: string): string[] {
  const entries = readdirSync(dir);
  const files: string[] = [];
  for (const entry of entries) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) {
      files.push(...walk(full));
    } else if (full.endsWith('.ts')) {
      files.push(full);
    }
  }
  return files;
}

describe('engine and data purity', () => {
  it('keeps src/engine and src/data free of React Native and Expo imports', () => {
    const files = [...walk('src/engine'), ...walk('src/data')];
    expect(files.length).toBeGreaterThan(5);
    for (const file of files) {
      const source = readFileSync(file, 'utf8');
      for (const pattern of FORBIDDEN) {
        expect(source, `${file} must stay pure TypeScript`).not.toMatch(pattern);
      }
    }
  });
});
