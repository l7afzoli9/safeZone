# Amin PWA — Backend, Privacy & Hosting Plan (Documentation Only)

> **Status:** Planning documentation only — **NOT BUILT**. The frontend currently operates in static preview mode (`src/services/api.ts` backed by `/public/mock/*` and `localStorage`). Do not deploy real user data collection before completing backend hardening, the real-device QA suite ([`PHYSICAL_DEVICE_CHECKLIST.md`](PHYSICAL_DEVICE_CHECKLIST.md)), and Law 09-08 legal sign-off.

---

## 1. Proposed Version-One Report Form (No Free-Text Note)

Removing free-text notes in v1 eliminates the primary vector for accidental PII disclosure (names, phone numbers, license plates), defamation, and manual moderation overhead before launching a backend.

- **Retained fields only:** `incident_type`, `zone_id` (coarse neighborhood catalog selection or on-device quantized neighborhood), and `time_bucket` (`morning`, `afternoon`, `evening`, `night`).
- **Removed in UI (`src/pages/ReportIncidentPage.tsx`):**
  - Drop `note` state (`line 90`), `MAX_NOTE_LENGTH` (`line 43`), `<Textarea>` + character counter (`lines 478–493`), and `Textarea` import (`line 25`).
  - Pass `note: null` (or omit `note` from `CreateReportInput` in `src/types/index.ts`). Keep Step 3 toggle/notice clear that the user's name is never published (`common.anonymousBadge` -> `"Sans votre nom"` / `"دون اسمك"`).
  - Omit note rendering for user-submitted v1 reports in `src/components/domain/ReportCard.tsx`.
- **Proposed i18n adjustments (`src/i18n/fr.json` & `src/i18n/ar.json`):**
  - `report.step3Title`: `"Tranche horaire"` (`fr`) / `"الفترة الزمنية"` (`ar`) (replacing `"Moment et détails"` / current subtitle mention of notes)
  - `report.step3Subtitle`: `"Indiquez simplement la tranche horaire approximative."` (`fr`) / `"حدّد الفترة الزمنية التقريبية فقط."` (`ar`)
  - Deprecate `report.noteLabel`, `report.notePlaceholder`, and `report.charCounter` until v2 moderation exists.

---

## 2. PHP & MySQL Backend Architecture

### A. Existing Infrastructure (`backend/`)

Already present in repository:
- [`backend/api/_bootstrap.php`](backend/api/_bootstrap.php): `.env` loader, strict origin CORS, PDO connection, JSON emitter, ephemeral hourly write rate limiter.
- [`backend/api/stations.php`](backend/api/stations.php), [`backend/api/cities.php`](backend/api/cities.php), [`backend/api/station-flags.php`](backend/api/station-flags.php), and [`backend/schema.sql`](backend/schema.sql) (`stations`, `station_flags`).

### B. Planned Endpoints (Swapping `src/services/api.ts`)

| Domain | Endpoint | Method(s) | Core Responsibility & Privacy Invariant |
| :--- | :--- | :--- | :--- |
| **Session & Rights** | `/api/me.php` | `GET`, `PATCH`, `DELETE` | Mints/reads `HttpOnly; Secure; SameSite=Lax` opaque session cookie (`token_hash` in MySQL). `PATCH` updates `language`, `theme`, `location_consent` (server sets `consent_updated_at`), and notification flags. `DELETE` hard-deletes session + cascades live trip and clears/removes user links, then expires cookie. |
| **Data Export** | `/api/export.php` | `GET` | Streams caller's `ExportedUserData` JSON (`session`, active `active_trip` if live, caller's own active `reports`). |
| **Zones & Presets** | `/api/zones.php`, `/api/route-hints.php` | `GET` | Serves reference neighborhood catalog (`min_display_threshold: 5`, `window_days: 14`) and route presets. |
| **GeoJSON & Choropleth** | `/api/areas.php` | `GET` | `?format=geojson&type=street\|neighborhood` serves static Geofabrik/Osmium extracts with cache headers. `?type=...&time_bucket=...&window=...` aggregates active, unexpired reports (`expires_at > UTC_TIMESTAMP()`) and **forces `below_threshold: true` with `null` counts whenever `report_count < 5` or `COUNT(DISTINCT session_id) < 5`**. |
| **Incident Reports & Votes** | `/api/reports.php` | `GET`, `POST` | `POST` enforces rate limits, rejects raw lat/lng fields, sets `expires_at = UTC_TIMESTAMP() + INTERVAL 14 DAY`, and stores coarse `zone_id` + `time_bucket` (with `note = NULL` in v1). `?action=vote` toggles confirm/dispute in `report_votes` without exposing voter lists. |
| **Ephemeral Trip Sharing** | `/api/trips.php` | `POST`, `GET`, `PATCH`, `DELETE` | Creates temporary `ActiveTrip` (`15`–`90 min`), defaults `approx_lat`/`approx_lng` to `NULL` (only accepts `2`-decimal coarse coords if user granted explicit consent), generates `128-bit` CSPRNG `share_token`, handles `pause`/`resume`/`alert`, and **hard-deletes** on `DELETE` ("end trip") or expiry. |

### C. Planned MySQL Tables (`InnoDB`, `utf8mb4`)

1. **`sessions`**: `id CHAR(36) PK`, `token_hash CHAR(64) UNIQUE`, `pseudonym VARCHAR(40)`, `language ENUM('fr','ar')`, `theme ENUM('system','light','dark')`, `location_consent TINYINT(1)`, `consent_updated_at DATETIME NULL`, `notif_zone_updates TINYINT(1)`, `notif_trip_reminders TINYINT(1)`, `notif_share_alerts TINYINT(1)`, `onboarding_completed TINYINT(1)`, `created_at DATETIME`, `last_seen_at DATETIME`.
2. **`areas`**: `id VARCHAR(64) PK`, `area_type ENUM('neighborhood','street')`, `neighborhood_id VARCHAR(64) NULL`, `city VARCHAR(64)`, `name_fr VARCHAR(160)`, `name_ar VARCHAR(160)`, `center_lat DECIMAL(6,3)`, `center_lng DECIMAL(6,3)`.
3. **`route_presets`**: `id VARCHAR(64) PK`, `origin_zone_id VARCHAR(64)`, `destination_zone_id VARCHAR(64)`, `estimated_minutes TINYINT UNSIGNED`, `advisory_key VARCHAR(64)`, `traversed_zone_ids JSON`.
4. **`reports`**: `id CHAR(36) PK`, `session_id CHAR(36) NULL`, `zone_id VARCHAR(64)`, `area_type ENUM('neighborhood','street') NULL`, `area_id VARCHAR(64) NULL`, `incident_type ENUM('theft','harassment','suspicious_activity','other')`, `time_bucket ENUM('morning','afternoon','evening','night')`, `note VARCHAR(500) NULL`, `is_anonymous TINYINT(1) DEFAULT 1`, `status ENUM('active','disputed','hidden') DEFAULT 'active'`, `created_at DATETIME`, `expires_at DATETIME`, indexed on `(area_type, area_id, status, expires_at, created_at)` and `(zone_id, status, expires_at)`.
5. **`report_votes`**: `report_id CHAR(36)`, `session_id CHAR(36)`, `choice ENUM('confirm','dispute')`, `created_at DATETIME`, `PRIMARY KEY (report_id, session_id)` with `ON DELETE CASCADE`.
6. **`active_trips`**: `id CHAR(36) PK`, `session_id CHAR(36)`, `share_token_hash CHAR(64) UNIQUE`, `duration_minutes SMALLINT UNSIGNED`, `note VARCHAR(140) NULL`, `status ENUM('active','paused','alerted')` (`'ended'` is never stored), `approx_lat DECIMAL(6,2) NULL`, `approx_lng DECIMAL(6,2) NULL`, `started_at DATETIME`, `expires_at DATETIME`, `last_update_at DATETIME`, `INDEX idx_trips_expires (expires_at)` with `FK (session_id) REFERENCES sessions(id) ON DELETE CASCADE`.

### D. Stored vs Never-Stored / Deleted Matrix

- **Exact GPS coordinates:** Never transmitted or stored for reports or nearest-station sorting (`src/services/geo.ts` discards exact browser coords on-device after resolving `zone_id`).
- **Contacts / recipients:** Never collected; trip sharing goes solely through the OS share sheet / clipboard.
- **Active trips (`active_trips`):** Live duration only; immediately hard-deleted on end (`DELETE /api/trips.php`) and swept by cron/event at `expires_at`. Zero historical trip log.
- **Trip coordinates (`approx_lat`, `approx_lng`):** Removed placeholder (`33.586, -7.632`); always `NULL` without explicit user location consent + explicit capture.
- **Reports & votes:** Expire and purge automatically after **14 days** (`expires_at <= UTC_TIMESTAMP()`).
- **Sessions:** Hard-deleted immediately via `DELETE /api/me.php` or swept after inactivity TTL (e.g. 90–180 days).

---

## 3. Known Limitations

1. **`/tmp` Rate-Limit Counter (`backend/api/_bootstrap.php:81–96`):**
   - *Single-host scope:* Bucket files (`sys_get_temp_dir()/amin_rl_<sha256>.cnt`) live on one PHP instance's local filesystem; horizontal multi-server setups split limits per node.
   - *Read-modify-write race condition:* `file_get_contents()` runs before `file_put_contents(..., LOCK_EX)` rather than holding an exclusive `flock()` across reading + incrementing + writing, allowing parallel bursts to overshoot the limit.
   - *Unbounded temp file growth:* Expired hourly `.cnt` files are never auto-pruned inside PHP and require an OS cron job (`find /tmp -name 'amin_rl_*.cnt' -mmin +120 -delete`) to prevent inode exhaustion.
   - *Carrier NAT / CGNAT & proxy IP edge cases:* Many mobile users sharing one telecom CGNAT egress IP can trigger false `429` blocks, whereas placing Nginx/Cloudflare in front makes `$_SERVER['REMOTE_ADDR']` reflect the proxy IP unless trusted forwarding headers are handled carefully.
   - *Default salt fallback:* Omitting `FLAG_RATE_LIMIT_SALT` falls back to `'amin-default-salt'`; production bootstrap must fail fast if unset.
2. **Threshold & Sybil Trade-Offs (`MIN_REPORTS = 5`):** Without user accounts or phone verification, coordinated spam across rotating mobile IPs + cleared cookies could still cross `5` distinct sessions in a low-traffic area, while genuine incidents in quiet areas stay suppressed (`below_threshold: true`).
3. **Ephemeral Trip Link Lookup & Status-Only Mode:** With `approx_lat`/`approx_lng` set to `NULL` by default, `/t/:token` communicates live countdown + `active`/`paused`/`alerted` status + optional note rather than live map tracking. Passing `?token=` in `GET` query strings also risks leaking live tokens into web server access logs unless sent in a custom/authorization header or `POST` lookup and excluded from logs.
4. **Static GeoJSON / Service-Worker Cache Drift:** Updating street/neighborhood GeoJSON extracts changes `area_id` sets; cached offline Workbox clients must align cleanly via versioned asset paths or cache busting.
5. **Cron Purge vs Database Backups:** Hard-deletes happen inline on expired reads plus scheduled SQL sweeps, leaving a brief pre-sweep gap and remaining inside filesystem/MySQL snapshots until backup rotation expires.
6. **In-App WebView Storage Isolation:** `localStorage` and cookies opened inside WhatsApp or Instagram in-app browsers are isolated from system Chrome/Safari and installed PWA contexts.
7. **Free-Text Moderation Exposure (Mitigated Only If v1 Drops `note`):** `strip_tags()` prevents XSS markup, not third-party names, phone numbers, or defamation; keeping v1 note-free avoids this on reports while `station_flags.note` still needs periodic moderation.

---

## 4. Moroccan Hosting Options & Law 09-08 Transfer Implications (For Lawyer Review)

All three providers below operate physical data center facilities in Morocco, enabling domestic storage under Law 09-08 while requiring counsel verification of subcontracting chains, backups, and CDN/DNS routing:

| Option | Facility & Fit | Law 09-08 / CNDP Transfer Implications to Confirm With Lawyer |
| :--- | :--- | :--- |
| **1. Genious Communications** *(Morocco local VPS / Cloud tier)* | Tier III-equivalent datacenter in **Nouaceur (near Casablanca)**; straightforward PHP/MySQL VPS & shared hosting for lean launch with ~5–15 ms domestic latency. | Verify provisioning specifically in the **Nouaceur (Morocco)** cluster rather than European nodes; verify where automated offsite backups, DNS/anti-DDoS proxies, control-panel telemetry, and transactional email are hosted (any storage or remote admin access outside Morocco triggers Art. 43–44 checks). Execute a Moroccan Art. 23 *sous-traitance* DPA. |
| **2. inwi Business Sovereign Cloud** *(Wana Corporate)* | Network of Uptime Institute **Tier III** Moroccan datacenters (including Rabat Technopolis) offering sovereign VPS/VDC, domestic Backup-as-a-Service (`BaaS`), Disaster Recovery (`DRaaS`), WAF, anti-DDoS, and a local SOC. | Primary compute, MySQL storage, backups, and WAF/SOC security logs remain **within Morocco**, avoiding international transfers across primary infrastructure — verify no optional managed security/CDN add-ons route traffic or IP logs through foreign scrubbing centers; execute telecom DPA under Art. 23–24. |
| **3. Atlas Cloud Services** *(UM6P, Benguerir)* | **Tier III / Tier IV** sovereign cloud campus in **Benguerir** offering bare-metal/IaaS designed for Moroccan public-sector and regulated data residency. | Strongest domestic residency alignment (`PUE ~1.5`, Moroccan ownership/jurisdiction); lawyer should confirm vendor contracts for underlying hardware/hypervisor/managed partner tooling (e.g., ensure no remote support portal, telemetry, or disaster-recovery replication leaves Morocco) and formalize Art. 23–24 security & audit terms. |

*(Reference comparison for counsel: if considering EU/France hosting such as OVHcloud, CNDP Deliberation No. 236-2015 places EU member states on Morocco's adequate-country list, **but** hosting outside Morocco remains a cross-border transfer requiring prior CNDP formalities and adds ~30–50+ ms latency.)*

---

## 5. Morocco Law 09-08 (CNDP) Pre-Launch Legal Review Checklist

1. **CNDP Prior Formalities (Articles 12–21):** Confirm whether pseudonymous `sessions`, hourly rate-limit IP hashes, `active_trips`, `station_flags`, and incident `reports` require a *déclaration préalable* or *demande d'autorisation* (and confirm whether v1 without free-text `note` avoids sensitive/judicial allegation issues under Art. 4).
2. **Pseudonymous vs Anonymous Terminology (Article 1):** Verify whether session cookies, timestamps, IP-hashed `/tmp` buckets, and `active_trips` qualify as personal data in CNDP practice; client copy has been switched to *"sans votre nom"* / *"دون اسمك"* pending counsel review.
3. **Article 5 Statutory Privacy Policy:** Expand [PrivacyPolicySheet.tsx](src/components/domain/PrivacyPolicySheet.tsx) / `i18n` with controller legal identity, Moroccan physical address, rights request email, recipient/processor categories, exact retention durations, and CNDP declaration/authorization number.
4. **Explicit Location Consent (Article 4):** Verify consent language covers on-device neighborhood detection (`ReportIncidentPage.tsx` `handleDetectZone` — currently triggered by explicit button tap without checking `session.location_consent` beforehand) and any future trip area sharing; placeholder trip coordinates have been removed (`approx_lat: null`, `approx_lng: null`).
5. **User Rights Semantics (Articles 7–9):** Align `DELETE /api/me.php` behavior and Settings copy on whether active `< 14`-day reports submitted by a deleting user are hard-deleted or disassociated (`session_id = NULL`).
6. **Subcontractors, Backups & Access Logs (Articles 23–25, 43–44):** Scrub/omit IPs and `/t/<token>` query strings from Apache/Nginx/error logs, rotate DB backups alongside `14`-day/immediate-delete promises, and validate chosen Moroccan host's backup/CDN/support data boundaries with legal counsel.
