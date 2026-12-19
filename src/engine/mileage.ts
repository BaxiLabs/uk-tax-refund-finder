import {
  EMPLOYEE_EXPENSES_2026_27,
  SOLE_TRADER_SIMPLIFIED_2026_27,
} from '../data/rates-2026-27';
import { gbp, nonNegative } from './money';
import type { VehicleKind } from './types';

export function approvedMileageAmountGbp(params: {
  vehicle: VehicleKind;
  businessMiles: number;
  schedule: 'paye-2026-27' | 'sole-trader-2026-27' | 'paye-pre-2026';
}): number {
  const miles = nonNegative(params.businessMiles);
  if (params.vehicle === 'motorcycle') {
    const rate =
      params.schedule === 'sole-trader-2026-27'
        ? SOLE_TRADER_SIMPLIFIED_2026_27.mileage.motorcycleRate
        : EMPLOYEE_EXPENSES_2026_27.mileage.motorcycleRate;
    return gbp(miles * rate);
  }
  if (params.vehicle === 'bicycle') {
    return gbp(miles * EMPLOYEE_EXPENSES_2026_27.mileage.bicycleRate);
  }

  const firstBand = EMPLOYEE_EXPENSES_2026_27.mileage.carVanFirstBandMiles;
  const firstRate =
    params.schedule === 'paye-pre-2026'
      ? 0.45
      : EMPLOYEE_EXPENSES_2026_27.mileage.carVanFirstRate;
  const thereafter =
    params.schedule === 'sole-trader-2026-27'
      ? SOLE_TRADER_SIMPLIFIED_2026_27.mileage.carVanThereafterRate
      : EMPLOYEE_EXPENSES_2026_27.mileage.carVanThereafterRate;

  const firstMiles = Math.min(miles, firstBand);
  const restMiles = Math.max(0, miles - firstBand);
  return gbp(firstMiles * firstRate + restMiles * thereafter);
}
