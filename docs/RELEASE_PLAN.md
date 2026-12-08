# Release Plan — Amin

Everything below has been run or verified on this machine unless marked **[blocked]**.

## 0. Accounts and credentials you must supply

| Item | Needed for | Why |
|---|---|---|
| Release keystore + password, key alias | Android AAB/APK | Google Play rejects unsigned bundles; losing the keystore blocks every future update |
| Apple Developer Program membership | iOS | certificates + provisioning profiles cannot be generated without it |
| Google Play Console access | Android distribution | internal testing / production track |
| App Store Connect access + API key (.p8, key id, issuer id) | TestFlight / App Store | `altool` upload |
| Public API host with HTTPS | backend-enabled builds | `VITE_API_BASE_URL` must be `https://…` |
| Legal entity name + address, CNDP decision | privacy policy | placeholders in `public/privacy.html` §7 must be filled by counsel |

## 1. Web / PWA

```bash
npm ci
npm run check:i18n && npm test && npm run build
```
Deploy `dist/` to Netlify or Vercel (both configs are in the repo and set CSP, HSTS,
`X-Frame-Options`, cache rules). Set `VITE_API_BASE_URL=https://<api-host>` **at build time**
if the backend should be enabled; without it the app runs on bundled data.

## 2. Backend (PHP 8 + MySQL 8)

1. Copy `backend/.env.example` → `backend/.env`, fill DB credentials, `ALLOWED_ORIGIN`
   (must include your web origin **and** `capacitor://localhost,https://localhost`),
   `FLAG_RATE_LIMIT_SALT` (random, never the placeholder), `FLAG_RATE_LIMIT_PER_HOUR`.
2. `mysql -u root -p < backend/schema.sql` then seed/import:
   `python backend/import/import_stations.py` (Overpass, needs `OVERPASS_USER_AGENT`).
3. Serve `backend/api/` over **HTTPS** only. `health.php` reports missing salt, missing
   `ALLOWED_ORIGIN` and non-HTTPS requests as warnings — fix all three before launch.
4. Cron (weekly data refresh + retention):
   ```
   0 3 * * 0  python3 /path/to/import_stations.py
   0 4 * * *  mysql ... -e "DELETE FROM report_votes WHERE report_id IN (SELECT id FROM reports WHERE expires_at < UTC_TIMESTAMP()); DELETE FROM reports WHERE expires_at < UTC_TIMESTAMP(); DELETE FROM station_flags WHERE created_at < UTC_TIMESTAMP() - INTERVAL 30 DAY;"
   ```

## 3. Android release

```bash
npm run build:native
cd android
# one-time: create the keystore (keep the .jks offline, never in git)
keytool -genkeypair -v -keystore release.keystore -alias amin \
  -keyalg RSA -keysize 2048 -validity 10000
# then either android/keystore.properties (gitignored, see keystore.properties.example)
./gradlew bundleRelease assembleRelease
$ANDROID_HOME/build-tools/<v>/apksigner verify --print-certs app/build/outputs/apk/release/app-release.apk
```
Play requirements in this project: `minSdk 26`, `targetSdk 37` (satisfies the API 36+
requirement), app id `ma.amin.safety`, `versionCode`/`versionName` currently `1` / `1.0` in
`android/app/build.gradle` — bump both per release.

**[blocked]** Signed artifacts need the keystore or CI secrets
(`ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`,
`ANDROID_KEY_PASSWORD`). With them, run the `android-release` job via *Run workflow*; it
builds and verifies both the AAB and the APK.

## 4. iOS without a Mac

1. Create the distribution certificate (`.p12`) and the App Store provisioning profile for
   `ma.amin.safety` in App Store Connect / the Apple Developer portal, or use Xcode's
   automatic signing once on any Mac-equivalent and export them.
2. Base64-encode both and add the secrets:
   `APPLE_TEAM_ID`, `IOS_PROFILE_NAME`, `BUILD_CERTIFICATE_BASE64`, `P12_PASSWORD`,
   `KEYCHAIN_PASSWORD`, `IOS_PROVISIONING_PROFILE_BASE64`,
   `APP_STORE_CONNECT_KEY_ID`, `APP_STORE_CONNECT_ISSUER_ID`, `APP_STORE_CONNECT_KEY_BASE64`.
3. Push to `main` → **Actions → iOS Signed Release → Run workflow**.
   The job fails with an explicit `::error::` naming any missing secret.
4. Download the `amin-ios-signed-ipa` artifact from the run. Upload to TestFlight by
   re-running with **upload_to_testflight** enabled (uses `xcrun altool`).
5. Unsigned builds stay available in `native-builds.yml` (`amin-ios-builds` artifact) for
   compile verification only — they cannot be installed on a phone.

**[blocked]** No Apple secrets exist yet, so no signed iOS build has been produced.

## 5. Store readiness checklist

- [ ] App name, icons (`cap run cap:assets`), screenshots (`docs/store-screenshots/`)
- [ ] Privacy policy URL live and matching the shipped behaviour (§7 of `privacy.html`)
- [ ] Data Safety form (Play) / Privacy Nutrition Labels (Apple) updated — see `docs/STORE_LISTING_AND_PRIVACY.md`
- [ ] Permissions declared in the listing: location (approximate + precise for Safety Mode), camera
- [ ] Data deletion path documented and reachable from Settings
- [ ] Support contact verified (`privacy@amin.ma` is currently a placeholder)
- [ ] CNDP position documented by counsel
- [ ] `versionCode` / `MARKETING_VERSION` bumped and release notes written

## 6. Rollout order

1. Web + PWA (no backend) — verifies the shipped experience end to end.
2. Backend on a staging host with `ALLOWED_ORIGIN` limited to staging.
3. Android internal testing track with the signed AAB.
4. TestFlight (external or internal group).
5. Public release after CNDP/legal sign-off and store-label accuracy review.
