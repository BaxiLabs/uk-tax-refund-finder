# UK Tax Allowance & Refund Finder

DIY estimates for UK allowances, reliefs, and tax traps. You claim any refund yourself on GOV.UK.

**Independent tool — Not affiliated with HMRC or the UK Government.**

## What’s in the app

- Phase 1: audited 2026–27 rates and a pure TypeScript tax engine (`runTaxCheckup`)
- Phase 2: 60-second checkup, free results, claim-pack paywall, GOV.UK checklist, and PDF export
- Phase 3: EAS Build profiles, store-ready icons, in-app Privacy/Terms/Compliance, CI, and a store release checklist

Quiz answers, unlock state, and checklist ticks stay on the device in AsyncStorage.

## Scripts

```bash
npm test
npm run typecheck
npx expo-doctor
npm start
```

## Purchases

The claim pack uses RevenueCat products `tax_pack_2026_27` (£14.99 one-time) and `annual_tax_pass` (£19.99/year).

If RevenueCat public keys are missing, or the app is running on Expo web, purchases run in local preview mode so the free → paywall → unlock → restore flow can be tested without App Store Connect or Google Play keys.

Copy [`.env.example`](.env.example) to `.env` and add the public keys. Never commit real keys.

```bash
EXPO_PUBLIC_REVENUECAT_IOS_API_KEY
EXPO_PUBLIC_REVENUECAT_ANDROID_API_KEY
EXPO_PUBLIC_REVENUECAT_WEB_API_KEY
```

Bundle identifier and Android package: `com.baxilabs.uktaxrefundfinder`.

Store submission steps live in [`docs/STORE_RELEASE_CHECKLIST.md`](docs/STORE_RELEASE_CHECKLIST.md).

## Source of truth

Rates, thresholds, backdate rules and official URLs come from [`docs/uk-tax-2026-27-verified-rates.md`](docs/uk-tax-2026-27-verified-rates.md), verified against GOV.UK on 19 Dec 2026.

## Compliance

- DIY self-claim only
- Factual tax-rule math only — no regulated product or provider recommendations
- Direct official `gov.uk` citations on every relief
