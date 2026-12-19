import {
  GOV_UK,
  RENT_A_ROOM,
  TAX_YEAR_CURRENT,
  TRADING_PROPERTY_ALLOWANCES,
} from '../data/rates-2026-27';
import { formatGbp, formatRate, gbp, nonNegative } from './money';
import type {
  PropertyIncomeInput,
  ReliefBreakdown,
  RentARoomInput,
  TradingIncomeInput,
} from './types';

function allowanceVsExpenses(params: {
  grossGbp: number;
  expensesGbp: number | undefined;
  allowanceGbp: number;
}): {
  profitIfFullGross: number;
  profitWithAllowance: number;
  profitWithExpenses: number | undefined;
  chosenProfit: number;
  usedAllowance: boolean;
} {
  const gross = nonNegative(params.grossGbp);
  const profitIfFullGross = gross;
  const profitWithAllowance = gbp(Math.max(0, gross - params.allowanceGbp));
  const profitWithExpenses =
    params.expensesGbp === undefined
      ? undefined
      : gbp(Math.max(0, gross - nonNegative(params.expensesGbp)));

  if (profitWithExpenses === undefined) {
    return {
      profitIfFullGross,
      profitWithAllowance,
      profitWithExpenses,
      chosenProfit: profitWithAllowance,
      usedAllowance: true,
    };
  }

  const usedAllowance = profitWithAllowance <= profitWithExpenses;
  return {
    profitIfFullGross,
    profitWithAllowance,
    profitWithExpenses,
    chosenProfit: usedAllowance ? profitWithAllowance : profitWithExpenses,
    usedAllowance,
  };
}

export function calculateTradingAllowance(params: {
  trading: TradingIncomeInput | undefined;
  marginalRate: number;
}): ReliefBreakdown {
  const result: ReliefBreakdown = {
    id: 'trading-allowance',
    title: '£1,000 trading allowance',
    kind: 'allowance',
    matched: false,
    estimatedSavingGbp: 0,
    applicableTaxYears: [TAX_YEAR_CURRENT],
    claimMethods: ['Self Assessment'],
    govUkUrl: GOV_UK.tradingPropertyAllowances,
    additionalUrls: [],
    mathSteps: [],
    caveats: [
      'If gross trading income is £1,000 or less you may not need to tell HMRC, subject to the published exceptions.',
      'If gross income is above £1,000 you can deduct the £1,000 allowance instead of actual expenses.',
    ],
  };

  if (!params.trading || nonNegative(params.trading.grossGbp) <= 0) {
    result.mathSteps = [
      {
        label: 'No trading income supplied',
        expression: 'Trading allowance not assessed',
        valueGbp: 0,
      },
    ];
    return result;
  }

  const comparison = allowanceVsExpenses({
    grossGbp: params.trading.grossGbp,
    expensesGbp: params.trading.expensesGbp,
    allowanceGbp: TRADING_PROPERTY_ALLOWANCES.tradingAllowance,
  });
  const baseline =
    comparison.profitWithExpenses ?? comparison.profitIfFullGross;
  const profitReduction = gbp(Math.max(0, baseline - comparison.chosenProfit));
  const relief = gbp(profitReduction * params.marginalRate);

  result.matched = relief > 0 || comparison.chosenProfit === 0;
  result.estimatedSavingGbp = relief;
  result.mathSteps = [
    {
      label: 'Gross trading income',
      expression: 'Casual or miscellaneous trading receipts',
      valueGbp: nonNegative(params.trading.grossGbp),
    },
    {
      label: 'Profit using £1,000 allowance',
      expression: `max(0, gross − £1,000)`,
      valueGbp: comparison.profitWithAllowance,
    },
    {
      label: 'Taxable profit used',
      expression: comparison.usedAllowance
        ? 'Allowance gives the lower taxable profit'
        : 'Actual expenses give the lower taxable profit',
      valueGbp: comparison.chosenProfit,
    },
    {
      label: 'Estimated Income Tax difference',
      expression: `${formatGbp(profitReduction)} × ${formatRate(params.marginalRate)}`,
      valueGbp: relief,
    },
  ];

  if (nonNegative(params.trading.grossGbp) <= TRADING_PROPERTY_ALLOWANCES.tradingAllowance) {
    result.caveats.push(
      `Gross trading income of ${formatGbp(params.trading.grossGbp)} is within the £1,000 allowance, so taxable trading profit can be £0.`,
    );
  }

  return result;
}

export function calculatePropertyAllowanceAndRentARoom(params: {
  property: PropertyIncomeInput | undefined;
  rentARoom: RentARoomInput | undefined;
  marginalRate: number;
}): { property: ReliefBreakdown; rentARoom: ReliefBreakdown } {
  const rentGross = nonNegative(params.rentARoom?.grossGbp);
  const propertyGross = nonNegative(params.property?.grossGbp);
  const hasRentARoom = rentGross > 0;
  const hasProperty = propertyGross > 0;
  const shared = params.rentARoom?.incomeShared === true;
  const rentThreshold = shared ? RENT_A_ROOM.sharedThreshold : RENT_A_ROOM.threshold;

  const rentResult: ReliefBreakdown = {
    id: 'rent-a-room',
    title: 'Rent a Room scheme',
    kind: 'allowance',
    matched: false,
    estimatedSavingGbp: 0,
    applicableTaxYears: [TAX_YEAR_CURRENT],
    claimMethods: ['Self Assessment'],
    govUkUrl: GOV_UK.rentARoom,
    additionalUrls: [GOV_UK.tradingPropertyAllowances],
    mathSteps: [],
    caveats: [
      'Rent a Room gives £7,500 a year tax-free, or £3,750 if the income is shared.',
      'You cannot use the Property Allowance and Rent a Room on the same income.',
    ],
  };

  const propertyResult: ReliefBreakdown = {
    id: 'property-allowance',
    title: '£1,000 property allowance',
    kind: 'allowance',
    matched: false,
    estimatedSavingGbp: 0,
    applicableTaxYears: [TAX_YEAR_CURRENT],
    claimMethods: ['Self Assessment'],
    govUkUrl: GOV_UK.tradingPropertyAllowances,
    additionalUrls: [GOV_UK.rentARoom],
    mathSteps: [],
    caveats: [
      'The £1,000 property allowance cannot be combined with Rent a Room.',
      'If gross property income is £1,000 or less you may not need to tell HMRC, subject to the published exceptions.',
    ],
  };

  if (hasRentARoom) {
    const comparison = allowanceVsExpenses({
      grossGbp: rentGross,
      expensesGbp: params.rentARoom?.expensesGbp,
      allowanceGbp: rentThreshold,
    });
    const baseline = comparison.profitWithExpenses ?? comparison.profitIfFullGross;
    const reduction = gbp(Math.max(0, baseline - comparison.chosenProfit));
    const relief = gbp(reduction * params.marginalRate);
    rentResult.matched = true;
    rentResult.estimatedSavingGbp = relief;
    rentResult.mathSteps = [
      {
        label: 'Gross Rent a Room income',
        expression: shared ? 'Shared income; threshold £3,750' : 'Threshold £7,500',
        valueGbp: rentGross,
      },
      {
        label: 'Tax-free threshold',
        expression: shared ? '£3,750 because the income is shared' : '£7,500',
        valueGbp: rentThreshold,
      },
      {
        label: 'Taxable profit after Rent a Room',
        expression: comparison.usedAllowance
          ? `max(0, gross − ${formatGbp(rentThreshold)})`
          : 'Actual expenses give the lower taxable profit',
        valueGbp: comparison.chosenProfit,
      },
      {
        label: 'Estimated Income Tax difference',
        expression: `${formatGbp(reduction)} × ${formatRate(params.marginalRate)}`,
        valueGbp: relief,
      },
    ];

    if (hasProperty) {
      propertyResult.matched = false;
      propertyResult.estimatedSavingGbp = 0;
      propertyResult.mathSteps = [
        {
          label: 'Mutual exclusion',
          expression:
            'Rent a Room income is present, so the £1,000 Property Allowance is not applied to the same receipts',
          valueGbp: 0,
        },
      ];
      propertyResult.caveats.push(
        'Property Allowance was set to £0 because Rent a Room was used. HMRC does not allow both on the same income.',
      );
      rentResult.caveats.push(
        'Property income was also supplied. Rent a Room was applied and Property Allowance was excluded.',
      );
    }

    return { property: propertyResult, rentARoom: rentResult };
  }

  rentResult.mathSteps = [
    {
      label: 'No Rent a Room income supplied',
      expression: 'Scheme not assessed',
      valueGbp: 0,
    },
  ];

  if (!hasProperty) {
    propertyResult.mathSteps = [
      {
        label: 'No property income supplied',
        expression: 'Property allowance not assessed',
        valueGbp: 0,
      },
    ];
    return { property: propertyResult, rentARoom: rentResult };
  }

  const comparison = allowanceVsExpenses({
    grossGbp: propertyGross,
    expensesGbp: params.property?.expensesGbp,
    allowanceGbp: TRADING_PROPERTY_ALLOWANCES.propertyAllowance,
  });
  const baseline = comparison.profitWithExpenses ?? comparison.profitIfFullGross;
  const reduction = gbp(Math.max(0, baseline - comparison.chosenProfit));
  const relief = gbp(reduction * params.marginalRate);
  propertyResult.matched = relief > 0 || comparison.chosenProfit === 0;
  propertyResult.estimatedSavingGbp = relief;
  propertyResult.mathSteps = [
    {
      label: 'Gross property income',
      expression: 'Property receipts excluding Rent a Room',
      valueGbp: propertyGross,
    },
    {
      label: 'Profit using £1,000 allowance',
      expression: 'max(0, gross − £1,000)',
      valueGbp: comparison.profitWithAllowance,
    },
    {
      label: 'Estimated Income Tax difference',
      expression: `${formatGbp(reduction)} × ${formatRate(params.marginalRate)}`,
      valueGbp: relief,
    },
  ];

  return { property: propertyResult, rentARoom: rentResult };
}
