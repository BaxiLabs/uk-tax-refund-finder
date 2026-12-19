import type { TaxCheckupSummary } from '../engine/types';
import { displayGbp } from './format';

export interface ResultsHeroCopy {
  showAmount: boolean;
  amountGbp: number;
  title: string;
  body: string;
  secondary?: string;
}

/**
 * Free-results hero copy. Trap amounts are annual charges or benefits at
 * risk — never presented as a cash refund.
 */
export function resultsHeroCopy(
  summary: Pick<
    TaxCheckupSummary,
    'totalEstimatedSavingGbp' | 'totalAtStakeGbp' | 'matchedReliefCount'
  >,
): ResultsHeroCopy {
  const saving = summary.totalEstimatedSavingGbp;
  const atStake = summary.totalAtStakeGbp;
  const matchedCount = summary.matchedReliefCount;

  if (saving > 0) {
    return {
      showAmount: true,
      amountGbp: saving,
      title: 'Estimated unclaimed refund / tax saving',
      body: `${matchedCount} matched reliefs or traps. Exact figures and claim steps stay locked until you unlock the claim pack.`,
      secondary:
        atStake > 0
          ? `Plus ${displayGbp(atStake)}/yr in tax traps or benefits at stake`
          : undefined,
    };
  }

  if (atStake > 0) {
    return {
      showAmount: true,
      amountGbp: atStake,
      title: 'Tax trap or benefit at stake',
      body: 'These figures are annual tax charges or childcare benefits at risk on the current inputs. They are not a cash refund. The unlocked Action Pack shows the exact statutory ANI math and GOV.UK rules.',
    };
  }

  return {
    showAmount: false,
    amountGbp: 0,
    title: 'Matched items from this checkup',
    body: `${matchedCount} matched reliefs or traps. Exact figures and claim steps stay locked until you unlock the claim pack.`,
  };
}

export function typicalRebateFirmFeeGbp(refundGbp: number): number {
  return Math.round(refundGbp * 0.36);
}
