# UK Tax Allowance & Refund Finder

Phase 1: Expo scaffold and a deterministic UK 2026–27 tax engine.

This is an independent DIY tool. It is not affiliated with HMRC or the UK Government. Users claim any refund themselves on GOV.UK.

## What’s in Phase 1

- Expo SDK 58 + Expo Router + strict TypeScript
- Placeholder `app/` shell with the required compliance notice
- Audited 2026–27 rates and `gov.uk` citations in `src/data/rates-2026-27.ts`
- Pure TypeScript calculators in `src/engine/` (`runTaxCheckup`)
- Vitest coverage for reliefs, traps, rUK vs Scotland, and boundary incomes

`src/engine/` and `src/data/` have no React Native or Expo imports.

## Scripts

```bash
npm test
npm run typecheck
npm start
```

## Source of truth

Rates, thresholds, backdate rules and official URLs come from [`docs/uk-tax-2026-27-verified-rates.md`](docs/uk-tax-2026-27-verified-rates.md), verified against GOV.UK on 19 Dec 2026.

## Compliance

- DIY self-claim only
- Factual tax-rule math only — no regulated product or provider recommendations
- Direct official `gov.uk` citations on every relief
