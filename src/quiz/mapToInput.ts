import type { TaxCheckupInput } from '../engine/types';
import { hasPayeEmployment, hasSoleTraderWork, quizTotalIncomeGbp } from './income';
import type { QuizAnswers } from './types';

function positive(value: number | undefined): number | undefined {
  if (value === undefined || Number.isNaN(value) || value <= 0) {
    return undefined;
  }
  return value;
}

export function mapQuizAnswersToInput(answers: QuizAnswers): TaxCheckupInput {
  const nation = answers.nation ?? 'rUK';
  const input: TaxCheckupInput = { nation };

  if (answers.employmentType === 'paye' || answers.employmentType === 'both') {
    input.employmentIncomeGbp = answers.employmentIncomeGbp ?? 0;
  }
  if (
    answers.employmentType === 'sole_trader' ||
    answers.employmentType === 'both'
  ) {
    input.selfEmploymentProfitGbp = answers.selfEmploymentProfitGbp ?? 0;
  }

  if (answers.pensionScheme && answers.pensionScheme !== 'none') {
    const amount = answers.pensionContributionGbp ?? 0;
    input.pension = {
      scheme: answers.pensionScheme,
      ...(answers.pensionScheme === 'relief_at_source'
        ? { netContributionGbp: amount }
        : { grossContributionGbp: amount }),
    };
  }

  if ((answers.giftAidGbp ?? 0) > 0) {
    input.giftAid = { netDonationsGbp: answers.giftAidGbp ?? 0 };
  }

  if (answers.hasChildren) {
    const children = Math.max(1, Math.floor(answers.childrenCount ?? 1));
    input.childcare = {
      children,
      disabledChildren: answers.disabledChildren ?? 0,
      usesTaxFreeChildcare: answers.usesTaxFreeChildcare,
      usesThirtyHoursFundedChildcare: answers.usesThirtyHoursFundedChildcare,
    };
    input.childBenefit = {
      claiming: answers.claimingChildBenefit === true,
      children,
    };
  }

  if (answers.marriedOrCivilPartnership) {
    input.marriageAllowance = {
      marriedOrCivilPartnership: true,
      userGrossIncomeGbp: quizTotalIncomeGbp(answers),
      partnerGrossIncomeGbp: answers.partnerGrossIncomeGbp ?? 0,
      partnerNation: nation,
      includeBackdate: answers.includeMarriageBackdate !== false,
    };
  }

  if (hasPayeEmployment(answers) && answers.wfhRequired !== undefined) {
    input.payeWfh = {
      requiredToWorkFromHome: answers.wfhRequired === true,
      hasEvidenceOfRequirement: answers.wfhEvidence === true,
    };
  }

  if (hasPayeEmployment(answers)) {
    const fees = positive(answers.professionalFeesGbp);
    const miles = positive(answers.payeBusinessMiles);
    if (fees || answers.claimsUniformFlatRate || miles) {
      input.employeeExpenses = {
        professionalFeesGbp: fees,
        claimsUniformFlatRate: answers.claimsUniformFlatRate === true,
        mileage: miles
          ? {
              vehicle: answers.payeVehicle ?? 'car_van',
              businessMiles: miles,
              employerReimbursementGbp: answers.payeMileageReimbursedGbp ?? 0,
            }
          : undefined,
      };
    }
  }

  const tradingGross = positive(answers.tradingGrossGbp);
  if (tradingGross) {
    input.trading = {
      grossGbp: tradingGross,
      expensesGbp: answers.tradingExpensesGbp,
    };
  }

  const rentGross = positive(answers.rentARoomGrossGbp);
  if (rentGross) {
    input.rentARoom = {
      grossGbp: rentGross,
      incomeShared: answers.rentARoomShared === true,
    };
  }

  const propertyGross = positive(answers.propertyGrossGbp);
  if (propertyGross) {
    input.property = {
      grossGbp: propertyGross,
      expensesGbp: answers.propertyExpensesGbp,
    };
    input.propertyIncomeGbp = propertyGross;
  }

  if (hasSoleTraderWork(answers)) {
    const miles = positive(answers.soleTraderMiles);
    const hours = answers.soleTraderWfhHoursPerMonth;
    if (miles || (hours !== undefined && hours > 0)) {
      input.soleTrader = {
        mileage: miles
          ? {
              vehicle: answers.soleTraderVehicle ?? 'car_van',
              businessMiles: miles,
            }
          : undefined,
        claimedCapitalAllowancesOnVehicle:
          answers.claimedCapitalAllowancesOnVehicle === true,
        wfhHoursPerMonth: hours,
        wfhMonths: answers.soleTraderWfhMonths ?? 12,
      };
    }
  }

  return input;
}
