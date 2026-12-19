import { describe, expect, it } from 'vitest';
import {
  LEGAL_DISCLAIMER,
  LEGAL_PRIVACY,
  LEGAL_PURCHASES,
  LEGAL_TERMS,
  OFFICIAL_GOV_UK_LINKS,
} from '../src/legal/copy';

describe('in-app privacy, terms and compliance copy', () => {
  it('states local-only processing and no account or data sale', () => {
    expect(LEGAL_PRIVACY.localProcessing).toMatch(/100% local on-device processing/i);
    expect(LEGAL_PRIVACY.neverLeaves).toMatch(/never leave your phone/i);
    expect(LEGAL_PRIVACY.neverLeaves).toMatch(/does not require an account/i);
    expect(LEGAL_PRIVACY.noSale).toMatch(/No personal data is sold/i);
  });

  it('keeps the independent-tool, DIY, and non-advice notices', () => {
    expect(LEGAL_DISCLAIMER.title).toBe('Compliance');
    expect(LEGAL_TERMS.title).toBe('Terms');
    expect(LEGAL_DISCLAIMER.independent).toBe(
      'Independent tool — Not affiliated with HMRC or the UK Government',
    );
    expect(LEGAL_DISCLAIMER.diy).toMatch(/DIY self-claim/i);
    expect(LEGAL_TERMS.diy).toMatch(/DIY self-claim/i);
    expect(LEGAL_DISCLAIMER.notAdvice).toMatch(/not FCA-regulated financial advice or tax advice/i);
  });

  it('describes Apple/Google billing, prices, and restore', () => {
    expect(LEGAL_PURCHASES.billing).toMatch(/Apple or Google/);
    expect(LEGAL_PURCHASES.taxPack).toContain('£14.99');
    expect(LEGAL_PURCHASES.annualPass).toContain('£19.99');
    expect(LEGAL_PURCHASES.restore).toMatch(/Restore Purchases/);
  });

  it('links only official gov.uk sources', () => {
    expect(OFFICIAL_GOV_UK_LINKS.length).toBeGreaterThan(2);
    for (const link of OFFICIAL_GOV_UK_LINKS) {
      expect(link.url.startsWith('https://www.gov.uk/')).toBe(true);
    }
  });
});
