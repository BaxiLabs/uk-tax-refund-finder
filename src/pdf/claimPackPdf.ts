import { COMPLIANCE } from '../data/rates-2026-27';
import type { ReliefBreakdown, TaxCheckupResult } from '../engine/types';

function formatGbp(value: number): string {
  return new Intl.NumberFormat('en-GB', {
    style: 'currency',
    currency: 'GBP',
  }).format(value);
}

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function kindLabel(kind: ReliefBreakdown['kind']): string {
  switch (kind) {
    case 'relief':
      return 'Relief';
    case 'trap':
      return 'Tax trap';
    case 'allowance':
      return 'Allowance';
    case 'expense':
      return 'Work expense';
  }
}

function claimChecklist(item: ReliefBreakdown): string[] {
  const steps: string[] = [];
  if (item.claimMethods.includes('GOV.UK online')) {
    steps.push('Open the official GOV.UK page and follow the online claim.');
  }
  if (item.claimMethods.includes('P87')) {
    steps.push(
      'If you do not complete Self Assessment, you can claim eligible employee expenses with form P87.',
    );
  }
  if (item.claimMethods.includes('Self Assessment')) {
    steps.push(
      'Enter the figures below on your Self Assessment return for the tax years shown.',
    );
  }
  if (item.claimMethods.includes('HMRC')) {
    steps.push(
      'If you do not complete Self Assessment, contact HMRC with the figures below.',
    );
  }
  steps.push('Keep payslips, receipts, mileage logs, or letters that support the claim.');
  steps.push('You claim yourself on GOV.UK. No repayment agent is involved.');
  return steps;
}

function renderRelief(item: ReliefBreakdown, claimed: boolean): string {
  const years = item.applicableTaxYears.join(', ');
  const math = item.mathSteps
    .map((step) => {
      const value =
        step.valueGbp !== undefined
          ? formatGbp(step.valueGbp)
          : step.value !== undefined
            ? String(step.value)
            : '';
      return `<li><strong>${escapeHtml(step.label)}:</strong> ${escapeHtml(step.expression)}${
        value ? ` — ${escapeHtml(value)}` : ''
      }</li>`;
    })
    .join('');
  const caveats = item.caveats
    .map((caveat) => `<li>${escapeHtml(caveat)}</li>`)
    .join('');
  const extraUrls = item.additionalUrls
    .map(
      (url) =>
        `<li><a href="${escapeHtml(url)}">${escapeHtml(url)}</a></li>`,
    )
    .join('');
  const checklist = claimChecklist(item)
    .map((step) => `<li>${escapeHtml(step)}</li>`)
    .join('');

  return `
    <section class="relief">
      <h2>${escapeHtml(item.title)}</h2>
      <p class="meta">${escapeHtml(kindLabel(item.kind))} · Tax years ${escapeHtml(years)} · ${
        claimed ? 'Marked as claimed' : 'Not yet marked as claimed'
      }</p>
      <p class="saving">${
        item.kind === 'trap'
          ? `Amount at stake: ${escapeHtml(formatGbp(item.amountAtStakeGbp ?? 0))} (annual tax charge or benefit at risk, not a cash refund)`
          : `Estimated saving: ${escapeHtml(formatGbp(item.estimatedSavingGbp))}`
      }</p>
      <h3>Figures to enter</h3>
      <ul>${math}</ul>
      <h3>Claim checklist</h3>
      <ol>${checklist}</ol>
      <h3>Official GOV.UK pages</h3>
      <p><a href="${escapeHtml(item.govUkUrl)}">${escapeHtml(item.govUkUrl)}</a></p>
      ${extraUrls ? `<ul>${extraUrls}</ul>` : ''}
      <h3>Important notes</h3>
      <ul>${caveats}</ul>
    </section>
  `;
}

export function matchedReliefs(result: TaxCheckupResult): ReliefBreakdown[] {
  return result.breakdown.filter((item) => item.matched);
}

export function buildClaimPackHtml(params: {
  result: TaxCheckupResult;
  claimedReliefIds?: string[];
}): string {
  const claimed = new Set(params.claimedReliefIds ?? []);
  const items = matchedReliefs(params.result);
  const nationLabel =
    params.result.nation === 'scotland'
      ? 'Scotland'
      : 'England, Wales and Northern Ireland';

  const body =
    items.length === 0
      ? '<p>No matched reliefs or traps were found from the answers supplied.</p>'
      : items.map((item) => renderRelief(item, claimed.has(item.id))).join('\n');

  return `<!DOCTYPE html>
<html lang="en-GB">
  <head>
    <meta charset="utf-8" />
    <title>2026/27 Claim Pack</title>
    <style>
      body { font-family: Georgia, "Times New Roman", serif; color: #1a2418; margin: 32px; line-height: 1.45; }
      h1 { font-size: 28px; margin-bottom: 8px; }
      h2 { font-size: 20px; margin: 0 0 8px; }
      h3 { font-size: 15px; margin: 16px 0 6px; }
      .banner { border: 2px solid #8a6d1f; background: #fff8e8; padding: 12px 16px; margin: 16px 0 24px; }
      .hero { font-size: 32px; font-weight: 700; }
      .relief { border-top: 1px solid #d9d2c5; padding: 18px 0; }
      .meta, .saving { margin: 4px 0; }
      a { color: #0f5c4c; }
      footer { margin-top: 32px; font-size: 13px; color: #3e4a3c; }
    </style>
  </head>
  <body>
    <p>Tax year ${escapeHtml(params.result.taxYear)} · ${escapeHtml(nationLabel)}</p>
    <h1>Your 2026/27 Claim Pack</h1>
    <div class="banner">
      <strong>${escapeHtml(COMPLIANCE.independentToolNotice)}</strong>
      <p>${escapeHtml(COMPLIANCE.diySelfClaimNotice)}</p>
      <p>${escapeHtml(COMPLIANCE.factualMathOnlyNotice)}</p>
    </div>
    ${
      params.result.summary.totalEstimatedSavingGbp > 0
        ? `<p class="hero">${escapeHtml(formatGbp(params.result.summary.totalEstimatedSavingGbp))}</p>
    <p>Estimated unclaimed refund / tax saving</p>
    ${
      params.result.summary.totalAtStakeGbp > 0
        ? `<p>Plus ${escapeHtml(formatGbp(params.result.summary.totalAtStakeGbp))}/yr in tax traps or benefits at stake. These are annual charges or benefits at risk, not a cash refund.</p>`
        : ''
    }`
        : params.result.summary.totalAtStakeGbp > 0
          ? `<p class="hero">${escapeHtml(formatGbp(params.result.summary.totalAtStakeGbp))}</p>
    <p>Tax trap or benefit at stake. These figures are annual tax charges or childcare benefits at risk on the current inputs. They are not a cash refund.</p>`
          : ''
    }
    <p>${params.result.summary.matchedReliefCount} matched reliefs or traps</p>
    ${body}
    <footer>
      ${escapeHtml(COMPLIANCE.independentToolNotice)}. Estimates use published tax rules only.
      Confirm every figure on the official GOV.UK page before you claim.
    </footer>
  </body>
</html>`;
}
