/// <reference types="node" />
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

function pngInfo(path: string): {
  width: number;
  height: number;
  colorType: number;
} {
  const buffer = readFileSync(path);
  expect(buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))).toBe(
    true,
  );
  return {
    width: buffer.readUInt32BE(16),
    height: buffer.readUInt32BE(20),
    colorType: buffer[25] ?? -1,
  };
}

describe('store-ready branded assets', () => {
  it('ships a 1024 App Store icon with no alpha channel', () => {
    const icon = pngInfo('assets/icon.png');
    expect(icon.width).toBe(1024);
    expect(icon.height).toBe(1024);
    expect(icon.colorType).toBe(2);
  });

  it('ships adaptive, splash, and favicon PNGs', () => {
    const adaptive = pngInfo('assets/adaptive-icon.png');
    const splash = pngInfo('assets/splash-icon.png');
    const favicon = pngInfo('assets/favicon.png');
    expect(adaptive.width).toBe(1024);
    expect(adaptive.height).toBe(1024);
    expect(splash.width).toBe(1024);
    expect(splash.height).toBe(1024);
    expect(favicon.width).toBeGreaterThanOrEqual(48);
    expect(favicon.height).toBe(favicon.width);
  });
});
