import { StyleSheet, Text, View } from 'react-native';
import type { QuizAnswers, QuizStepId } from '../quiz/types';
import {
  Body,
  Chip,
  ChoiceButton,
  CurrencyField,
  Muted,
  Title,
} from './components';
import { colors, spacing } from './theme';

const INCOME_PRESETS = [20_000, 30_000, 45_000, 55_000, 70_000, 90_000, 110_000];
const FEE_PRESETS = [0, 50, 100, 200, 400];
const MILE_PRESETS = [0, 1_000, 5_000, 10_000, 15_000];

export function QuizStepView({
  step,
  answers,
  onChange,
  onAutoAdvance,
}: {
  step: QuizStepId;
  answers: QuizAnswers;
  onChange: (patch: QuizAnswers) => void;
  onAutoAdvance: (patch: QuizAnswers) => void;
}) {
  switch (step) {
    case 'employment':
      return (
        <View style={styles.block}>
          <Title>How do you earn?</Title>
          <Body>
            Pick the option that matches this tax year. For example, a shop job
            is PAYE; freelance invoices are sole trader.
          </Body>
          <ChoiceButton
            label="PAYE employee"
            hint="Tax is taken from your wages."
            selected={answers.employmentType === 'paye'}
            onPress={() => onAutoAdvance({ employmentType: 'paye' })}
          />
          <ChoiceButton
            label="Sole trader"
            hint="You work for yourself and file Self Assessment."
            selected={answers.employmentType === 'sole_trader'}
            onPress={() => onAutoAdvance({ employmentType: 'sole_trader' })}
          />
          <ChoiceButton
            label="Both"
            hint="A PAYE job plus self-employed work."
            selected={answers.employmentType === 'both'}
            onPress={() => onAutoAdvance({ employmentType: 'both' })}
          />
        </View>
      );
    case 'nation':
      return (
        <View style={styles.block}>
          <Title>Where do you live for tax?</Title>
          <Body>
            Scotland uses different Income Tax bands, so this changes the
            estimate.
          </Body>
          <ChoiceButton
            label="England, Wales or Northern Ireland"
            selected={answers.nation === 'rUK'}
            onPress={() => onAutoAdvance({ nation: 'rUK' })}
          />
          <ChoiceButton
            label="Scotland"
            hint="Scottish starter, intermediate, higher, advanced and top rates apply."
            selected={answers.nation === 'scotland'}
            onPress={() => onAutoAdvance({ nation: 'scotland' })}
          />
        </View>
      );
    case 'income':
      return (
        <View style={styles.block}>
          <Title>What is your yearly income?</Title>
          <Body>
            Use your total pay before tax for this tax year. A rough figure is
            fine for the checkup.
          </Body>
          {answers.employmentType === 'both' ? (
            <>
              <CurrencyField
                label="PAYE wages"
                value={answers.employmentIncomeGbp}
                onChange={(employmentIncomeGbp) => onChange({ employmentIncomeGbp })}
              />
              <CurrencyField
                label="Self-employed profit"
                value={answers.selfEmploymentProfitGbp}
                onChange={(selfEmploymentProfitGbp) =>
                  onChange({ selfEmploymentProfitGbp })
                }
              />
            </>
          ) : (
            <CurrencyField
              label={
                answers.employmentType === 'sole_trader'
                  ? 'Self-employed profit'
                  : 'PAYE wages'
              }
              value={
                answers.employmentType === 'sole_trader'
                  ? answers.selfEmploymentProfitGbp
                  : answers.employmentIncomeGbp
              }
              onChange={(value) =>
                onChange(
                  answers.employmentType === 'sole_trader'
                    ? { selfEmploymentProfitGbp: value }
                    : { employmentIncomeGbp: value },
                )
              }
            />
          )}
          {answers.employmentType !== 'both' ? (
            <View style={styles.chips}>
              {INCOME_PRESETS.map((amount) => (
                <Chip
                  key={amount}
                  label={`£${amount.toLocaleString('en-GB')}`}
                  selected={
                    (answers.employmentType === 'sole_trader'
                      ? answers.selfEmploymentProfitGbp
                      : answers.employmentIncomeGbp) === amount
                  }
                  onPress={() =>
                    onChange(
                      answers.employmentType === 'sole_trader'
                        ? { selfEmploymentProfitGbp: amount }
                        : { employmentIncomeGbp: amount },
                    )
                  }
                />
              ))}
            </View>
          ) : null}
        </View>
      );
    case 'pension-gift-aid':
      return (
        <View style={styles.block}>
          <Title>Pension and charity gifts</Title>
          <Body>
            If you pay into a pension or give to charity, you may be able to
            reclaim extra tax. Skip if this does not apply.
          </Body>
          <Text style={styles.section}>Pension</Text>
          <ChoiceButton
            label="My pension takes money after tax"
            hint="Often called Relief at Source. The pension firm adds 20% and you may reclaim more."
            selected={answers.pensionScheme === 'relief_at_source'}
            onPress={() => onChange({ pensionScheme: 'relief_at_source' })}
          />
          <ChoiceButton
            label="My pension comes out of pay before tax"
            hint="Often called Net Pay. Tax relief is usually already given in your wages."
            selected={answers.pensionScheme === 'net_pay'}
            onPress={() => onChange({ pensionScheme: 'net_pay' })}
          />
          <ChoiceButton
            label="I do not pay into a pension"
            selected={answers.pensionScheme === 'none'}
            onPress={() =>
              onChange({ pensionScheme: 'none', pensionContributionGbp: 0 })
            }
          />
          {answers.pensionScheme && answers.pensionScheme !== 'none' ? (
            <CurrencyField
              label={
                answers.pensionScheme === 'relief_at_source'
                  ? 'Amount you paid in this year'
                  : 'Amount taken from pay this year'
              }
              value={answers.pensionContributionGbp}
              onChange={(pensionContributionGbp) =>
                onChange({ pensionContributionGbp })
              }
            />
          ) : null}
          <Text style={styles.section}>Gift Aid</Text>
          <Muted>
            Gift Aid is the extra a charity can claim when you tick the Gift Aid
            box. Example: £80 given with Gift Aid.
          </Muted>
          <CurrencyField
            label="Charity gifts with Gift Aid this year"
            value={answers.giftAidGbp}
            onChange={(giftAidGbp) => onChange({ giftAidGbp })}
          />
        </View>
      );
    case 'children':
      return (
        <View style={styles.block}>
          <Title>Do you have children?</Title>
          <Body>
            This checks Child Benefit and the £100,000 childcare limit. Skip the
            extra questions if you have no children.
          </Body>
          <ChoiceButton
            label="No children"
            selected={answers.hasChildren === false}
            onPress={() =>
              onAutoAdvance({
                hasChildren: false,
                childrenCount: 0,
                claimingChildBenefit: false,
              })
            }
          />
          <ChoiceButton
            label="Yes, I have children"
            selected={answers.hasChildren === true}
            onPress={() =>
              onChange({
                hasChildren: true,
                childrenCount: answers.childrenCount ?? 1,
              })
            }
          />
          {answers.hasChildren ? (
            <>
              <Text style={styles.section}>How many children?</Text>
              <View style={styles.chips}>
                {[1, 2, 3, 4].map((count) => (
                  <Chip
                    key={count}
                    label={String(count)}
                    selected={answers.childrenCount === count}
                    onPress={() => onChange({ childrenCount: count })}
                  />
                ))}
              </View>
              <ChoiceButton
                label="We claim Child Benefit"
                selected={answers.claimingChildBenefit === true}
                onPress={() => onChange({ claimingChildBenefit: true })}
              />
              <ChoiceButton
                label="We do not claim Child Benefit"
                selected={answers.claimingChildBenefit === false}
                onPress={() => onChange({ claimingChildBenefit: false })}
              />
              <ChoiceButton
                label="We use Tax-Free Childcare or 30 funded hours"
                selected={
                  answers.usesTaxFreeChildcare === true ||
                  answers.usesThirtyHoursFundedChildcare === true
                }
                onPress={() =>
                  onChange({
                    usesTaxFreeChildcare: true,
                    usesThirtyHoursFundedChildcare: true,
                  })
                }
              />
              <ChoiceButton
                label="We do not use Tax-Free Childcare or 30 funded hours"
                selected={
                  answers.usesTaxFreeChildcare === false &&
                  answers.usesThirtyHoursFundedChildcare === false
                }
                onPress={() =>
                  onChange({
                    usesTaxFreeChildcare: false,
                    usesThirtyHoursFundedChildcare: false,
                  })
                }
              />
            </>
          ) : null}
        </View>
      );
    case 'marriage':
      return (
        <View style={styles.block}>
          <Title>Are you married or in a civil partnership?</Title>
          <Body>
            Marriage Allowance can move £1,260 of tax-free allowance if one of
            you earns under £12,570. You can often backdate 4 years.
          </Body>
          <ChoiceButton
            label="No"
            selected={answers.marriedOrCivilPartnership === false}
            onPress={() =>
              onAutoAdvance({ marriedOrCivilPartnership: false })
            }
          />
          <ChoiceButton
            label="Yes"
            selected={answers.marriedOrCivilPartnership === true}
            onPress={() =>
              onChange({
                marriedOrCivilPartnership: true,
                includeMarriageBackdate: answers.includeMarriageBackdate ?? true,
              })
            }
          />
          {answers.marriedOrCivilPartnership ? (
            <>
              <CurrencyField
                label="Your partner’s yearly income"
                value={answers.partnerGrossIncomeGbp}
                onChange={(partnerGrossIncomeGbp) =>
                  onChange({ partnerGrossIncomeGbp })
                }
              />
              <ChoiceButton
                label="Include the 4-year backdate if eligible"
                selected={answers.includeMarriageBackdate !== false}
                onPress={() => onChange({ includeMarriageBackdate: true })}
              />
              <ChoiceButton
                label="This tax year only"
                selected={answers.includeMarriageBackdate === false}
                onPress={() => onChange({ includeMarriageBackdate: false })}
              />
            </>
          ) : null}
        </View>
      );
    case 'paye-wfh':
      return (
        <View style={styles.block}>
          <Title>Did you work from home between 2022 and April 2026?</Title>
          <Body>
            HMRC scrapped PAYE working-from-home relief from 6 April 2026, and
            only allows 2022/23–2025/26 backdates if your job required it (no
            office available).
          </Body>
          <ChoiceButton
            label="Yes — mandatory (no office available)"
            selected={
              answers.wfhWorkPattern === 'mandatory' ||
              (answers.wfhWorkPattern === undefined &&
                answers.wfhRequired === true)
            }
            onPress={() =>
              onChange({ wfhRequired: true, wfhWorkPattern: 'mandatory' })
            }
          />
          {answers.wfhRequired ? (
            <>
              <Text style={styles.section}>
                Do you have evidence of that requirement?
              </Text>
              <Muted>
                From 2022/23, HMRC expects evidence such as a letter or contract
                showing you had to work from home.
              </Muted>
              <ChoiceButton
                label="Yes, I have evidence"
                selected={answers.wfhEvidence === true}
                onPress={() => onAutoAdvance({ wfhEvidence: true })}
              />
              <ChoiceButton
                label="No, or not sure"
                selected={answers.wfhEvidence === false}
                onPress={() => onAutoAdvance({ wfhEvidence: false })}
              />
            </>
          ) : null}
          <ChoiceButton
            label="Yes — optional or hybrid (employer had an office)"
            hint="HMRC excludes optional/hybrid WFH, so this won't add to your estimate."
            selected={answers.wfhWorkPattern === 'optional_hybrid'}
            onPress={() =>
              onAutoAdvance({
                wfhRequired: false,
                wfhEvidence: false,
                wfhWorkPattern: 'optional_hybrid',
              })
            }
          />
          <ChoiceButton
            label="No — I worked on-site or in an office"
            selected={answers.wfhWorkPattern === 'on_site'}
            onPress={() =>
              onAutoAdvance({
                wfhRequired: false,
                wfhEvidence: false,
                wfhWorkPattern: 'on_site',
              })
            }
          />
        </View>
      );
    case 'paye-expenses':
      return (
        <View style={styles.block}>
          <Title>Work costs your employer did not cover</Title>
          <Body>
            Only include costs you paid yourself. Skip anything that does not
            apply.
          </Body>
          <CurrencyField
            label="Professional fees on HMRC’s approved list"
            value={answers.professionalFeesGbp}
            onChange={(professionalFeesGbp) => onChange({ professionalFeesGbp })}
          />
          <View style={styles.chips}>
            {FEE_PRESETS.map((amount) => (
              <Chip
                key={amount}
                label={amount === 0 ? 'None' : `£${amount}`}
                selected={(answers.professionalFeesGbp ?? 0) === amount}
                onPress={() => onChange({ professionalFeesGbp: amount })}
              />
            ))}
          </View>
          <ChoiceButton
            label="I wear a uniform or use tools I pay to maintain"
            hint="The usual flat rate is £60 unless your job is on the official list."
            selected={answers.claimsUniformFlatRate === true}
            onPress={() =>
              onChange({
                claimsUniformFlatRate: answers.claimsUniformFlatRate !== true,
              })
            }
          />
          <Text style={styles.section}>Work mileage in your own vehicle</Text>
          <Muted>Ordinary commuting does not count. Keep a mileage log.</Muted>
          <View style={styles.chips}>
            {(
              [
                ['car_van', 'Car or van'],
                ['motorcycle', 'Motorcycle'],
                ['bicycle', 'Bicycle'],
              ] as const
            ).map(([value, label]) => (
              <Chip
                key={value}
                label={label}
                selected={(answers.payeVehicle ?? 'car_van') === value}
                onPress={() => onChange({ payeVehicle: value })}
              />
            ))}
          </View>
          <CurrencyField
            label="Business miles this year"
            value={answers.payeBusinessMiles}
            onChange={(payeBusinessMiles) => onChange({ payeBusinessMiles })}
          />
          <View style={styles.chips}>
            {MILE_PRESETS.map((miles) => (
              <Chip
                key={miles}
                label={miles === 0 ? 'None' : `${miles.toLocaleString('en-GB')} miles`}
                selected={(answers.payeBusinessMiles ?? 0) === miles}
                onPress={() => onChange({ payeBusinessMiles: miles })}
              />
            ))}
          </View>
          <CurrencyField
            label="Mileage money your employer already paid"
            value={answers.payeMileageReimbursedGbp}
            onChange={(payeMileageReimbursedGbp) =>
              onChange({ payeMileageReimbursedGbp })
            }
          />
        </View>
      );
    case 'side-income':
      return (
        <View style={styles.block}>
          <Title>Any side income, lodger, or property rent?</Title>
          <Body>
            The first £1,000 of casual trading or property income can be
            tax-free. A lodger in your home can use the £7,500 Rent a Room
            limit. You cannot use both on the same rent.
          </Body>
          <CurrencyField
            label="Casual or side trading income"
            value={answers.tradingGrossGbp}
            onChange={(tradingGrossGbp) => onChange({ tradingGrossGbp })}
          />
          <CurrencyField
            label="Rent from a lodger in your home"
            value={answers.rentARoomGrossGbp}
            onChange={(rentARoomGrossGbp) => onChange({ rentARoomGrossGbp })}
          />
          <ChoiceButton
            label="The lodger income is shared with someone else"
            selected={answers.rentARoomShared === true}
            onPress={() =>
              onChange({ rentARoomShared: answers.rentARoomShared !== true })
            }
          />
          <CurrencyField
            label="Other property rental income"
            value={answers.propertyGrossGbp}
            onChange={(propertyGrossGbp) => onChange({ propertyGrossGbp })}
          />
        </View>
      );
    case 'sole-trader':
      return (
        <View style={styles.block}>
          <Title>Self-employed travel and home working</Title>
          <Body>
            Sole traders can use simple flat rates for business miles and hours
            worked at home. Skip if you keep full receipts instead.
          </Body>
          <View style={styles.chips}>
            {(
              [
                ['car_van', 'Car or van'],
                ['motorcycle', 'Motorcycle'],
              ] as const
            ).map(([value, label]) => (
              <Chip
                key={value}
                label={label}
                selected={(answers.soleTraderVehicle ?? 'car_van') === value}
                onPress={() => onChange({ soleTraderVehicle: value })}
              />
            ))}
          </View>
          <CurrencyField
            label="Business miles this year"
            value={answers.soleTraderMiles}
            onChange={(soleTraderMiles) => onChange({ soleTraderMiles })}
          />
          <ChoiceButton
            label="I already claimed capital allowances on this vehicle"
            selected={answers.claimedCapitalAllowancesOnVehicle === true}
            onPress={() =>
              onChange({
                claimedCapitalAllowancesOnVehicle:
                  answers.claimedCapitalAllowancesOnVehicle !== true,
              })
            }
          />
          <Text style={styles.section}>Hours worked at home each month</Text>
          <View style={styles.chips}>
            {[
              [0, 'None'],
              [25, '25–50'],
              [51, '51–100'],
              [101, '101+'],
            ].map(([hours, label]) => (
              <Chip
                key={String(hours)}
                label={String(label)}
                selected={(answers.soleTraderWfhHoursPerMonth ?? 0) === hours}
                onPress={() =>
                  onChange({
                    soleTraderWfhHoursPerMonth: Number(hours),
                    soleTraderWfhMonths: 12,
                  })
                }
              />
            ))}
          </View>
        </View>
      );
  }
}

const styles = StyleSheet.create({
  block: {
    gap: spacing.md,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  section: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.ink,
    marginTop: 4,
  },
});
