# Store release checklist

This guide is for Daniel to take **UK Tax Refund Finder** from this repo to internal testing and then to the App Store and Google Play.

The app is an independent DIY tax calculator. It is **not** affiliated with HMRC or the UK Government. Store listings, screenshots, and review notes must keep that distinction obvious.

## 1. Link Expo / EAS

1. Install the EAS CLI and sign in:

   ```bash
   npm install --global eas-cli
   eas login
   ```

2. From the repo root, create or link the Expo project:

   ```bash
   eas init
   ```

3. Copy the generated EAS project ID into `app.config.ts` (`extra.eas.projectId`), or set `EAS_PROJECT_ID` in the environment. Replace the placeholder `replace-with-eas-project-id`.

4. Confirm identifiers:

   - iOS bundle identifier: `com.baxilabs.uktaxrefundfinder`
   - Android package: `com.baxilabs.uktaxrefundfinder`
   - URL scheme: `uktaxrefundfinder`

## 2. Link RevenueCat

1. Create a RevenueCat project for this app.
2. Add the iOS app with bundle ID `com.baxilabs.uktaxrefundfinder`.
3. Add the Android app with package `com.baxilabs.uktaxrefundfinder`.
4. Create products that match the in-app IDs exactly:

   | Store product ID     | Type                         | Price   |
   | -------------------- | ---------------------------- | ------- |
   | `tax_pack_2026_27`   | Non-consumable / one-time    | £14.99  |
   | `annual_tax_pass`    | Auto-renewing subscription   | £19.99/year |

5. Attach both products to the RevenueCat entitlement `claim_pack`.
6. Copy the **public** SDK keys into a local `.env` file created from `.env.example`:

   ```bash
   EXPO_PUBLIC_REVENUECAT_IOS_API_KEY=appl_...
   EXPO_PUBLIC_REVENUECAT_ANDROID_API_KEY=goog_...
   ```

7. Never commit real keys. `.env` is gitignored. EAS production builds should receive the same `EXPO_PUBLIC_*` values as EAS secrets or environment variables.

## 3. Apple Developer and App Store Connect

1. Enrol in the Apple Developer Program if needed.
2. Register the App ID `com.baxilabs.uktaxrefundfinder`.
3. In App Store Connect, create the iOS app **UK Tax Refund Finder**.
4. Create in-app purchases:

   - `tax_pack_2026_27` — Non-Consumable, £14.99
   - `annual_tax_pass` — Auto-Renewable Subscription, £19.99/year

5. Complete Paid Apps agreements, tax, and banking.
6. Add a privacy policy URL. The in-app Privacy screen states that salary and tax answers stay on device.
7. In App Privacy, declare **Data Not Collected** if the production build still processes answers only on device and does not send personal data to your servers. Re-check this if analytics or accounts are added later.
8. Upload the 1024×1024 `assets/icon.png` (no transparency). Do not add an HMRC logo, UK Crown, GOV.UK crest, or other government-styled emblem to the icon, screenshots, or listing.

## 4. Google Play Console

1. Create the app **UK Tax Refund Finder** with package `com.baxilabs.uktaxrefundfinder`.
2. Create in-app products with the same IDs:

   - `tax_pack_2026_27` — one-time product, £14.99
   - `annual_tax_pass` — subscription, £19.99/year

3. Complete the Play payments profile, content rating, target audience, and Data safety form. Data safety should match the on-device privacy statement.
4. Use the adaptive icon (`assets/adaptive-icon.png` on `#0F5C4C`). Keep listing art independently branded.

## 5. Internal test builds

Android preview APK for side-loading:

```bash
eas build --platform android --profile preview
```

iOS Simulator preview build:

```bash
eas build --platform ios --profile preview
```

iOS TestFlight (device / App Store signed):

```bash
eas build --platform ios --profile production
eas submit --platform ios --profile production
```

Development client, if you need a debug build:

```bash
eas build --platform android --profile development
eas build --platform ios --profile development
```

Production store builds:

```bash
eas build --platform android --profile production
eas build --platform ios --profile production
```

`production.autoIncrement` is enabled, and `eas.json` uses remote app versioning.

## 6. Draft App Review notes

Paste and adapt these notes in App Store Connect and Play Console.

### Apple — Guideline 5.2.1 (Intellectual Property) and government affiliation

> UK Tax Refund Finder is an independent personal tax calculator published by Baxi Labs. It is not affiliated with, endorsed by, or operated by HMRC or the UK Government.
>
> The app does not use the HMRC logo, the UK Crown, the GOV.UK crest, or any other government emblem. The name describes the user’s own DIY task (finding allowances and estimating a refund) and does not present the app as an official government service.
>
> Estimates use published UK tax rules only. The user claims any refund themselves on GOV.UK. The app does not submit claims, act as a repayment agent, or take a percentage of any refund.
>
> Official sources are linked directly, for example https://www.gov.uk/income-tax-rates and https://www.gov.uk/marriage-allowance.
>
> In-app purchases unlock the calculation breakdown and checklist only. Billing is handled by Apple. Restore Purchases is available on the paywall and on the Privacy, terms and compliance screen.

### Google Play — Government apps / non-affiliation

> This is an independent consumer finance utility, not a government app. It is not affiliated with HMRC, GOV.UK, or the UK Government.
>
> The listing, icon, and screenshots do not use government insignia. The in-app notice “Independent tool — Not affiliated with HMRC or the UK Government” appears on Welcome, Results, Paywall, and the compliance screen.
>
> The app provides factual tax-rule estimates and links to official GOV.UK pages so the user can self-claim. It does not provide FCA-regulated financial advice or tax advice.

## 7. Pre-submit checks

- [ ] `npm test`, `npm run typecheck`, and `npx expo-doctor` pass
- [ ] Bundle ID / package are `com.baxilabs.uktaxrefundfinder`
- [ ] RevenueCat products `tax_pack_2026_27` and `annual_tax_pass` unlock entitlement `claim_pack`
- [ ] Restore Purchases works on a sandbox Apple ID and a Play license tester
- [ ] Privacy, Terms, and Compliance footer links open from Welcome, Results, and Paywall
- [ ] No government logos or crests in icon, splash, screenshots, or store text
- [ ] Store listing repeats the independent-tool disclaimer
