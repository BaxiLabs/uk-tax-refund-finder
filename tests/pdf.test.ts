import { describe, expect, it } from 'vitest';
import { COMPLIANCE } from '../src/data/rates-2026-27';
import { runTaxCheckup } from '../src/engine/checkup';
import { buildClaimPackHtml } from '../src/pdf/claimPackPdf';

describe('claim pack PDF HTML', () => {
  it('includes the compliance notice, matched reliefs, and gov.uk URLs', () => {
    const result = runTaxCheckup({
      nation: 'rUK',
      employmentIncomeGbp: 30_000,
      marriageAllowance: {
        marriedOrCivilPartnership: true,
        userGrossIncomeGbp: 30_000,
        partnerGrossIncomeGbp: 8_000,
      },
      employeeExpenses: {
        claimsUniformFlatRate: true,
        professionalFeesGbp: 200,
      },
    });

    const html = buildClaimPackHtml({
      result,
      claimedReliefIds: ['marriage-allowance'],
    });

    expect(html).toContain(COMPLIANCE.independentToolNotice);
    expect(html).toContain('Not affiliated with HMRC or the UK Government');
    expect(html).toContain('Marriage Allowance');
    expect(html).toContain('Your 2026/27 Claim Pack');
    expect(html).toContain('Marked as claimed');
    expect(html).toContain('https://www.gov.uk/marriage-allowance');
    expect(html).toContain('https://www.gov.uk/');
    expect(html).toContain('You claim yourself on GOV.UK');
    expect(html).toContain(COMPLIANCE.diySelfClaimNotice);
    expect(html).not.toMatch(/36%/);
  });

  it('shows tax-trap amounts at stake instead of a £0 refund hero', () => {
    const result = runTaxCheckup({
      nation: 'rUK',
      employmentIncomeGbp: 110_000,
      childcare: {
        children: 2,
        usesTaxFreeChildcare: true,
        usesThirtyHoursFundedChildcare: true,
      },
      childBenefit: { claiming: true, children: 2 },
    });
    const html = buildClaimPackHtml({ result });

    expect(result.summary.totalEstimatedSavingGbp).toBe(0);
    expect(result.summary.totalAtStakeGbp).toBeGreaterThan(0);
    expect(html).toContain('Tax trap or benefit at stake');
    expect(html).toContain('Amount at stake');
    expect(html).not.toContain('Estimated saving: £0.00');
    expect(html).toContain(COMPLIANCE.independentToolNotice);
  });
});
