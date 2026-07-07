# מגן שכן — Magen Shachen

> רוענן 2026-07-03 מול הקוד בפועל (server.js, config.js, package.json, README).

## מטרה
אפליקציה לשיתוף מרחבים מוגנים בחירום — "פנגו לממ"דים". מארחים רושמים את הממ"ד הפרטי שלהם כפנוי בזמן אזעקה; מחפשי מחסה מוצאים על מפה את הממ"ד הזמין הקרוב. poller של פיקוד העורף מפעיל/מבטל ממ"דים אוטומטית לפי אזעקות בערים המנוטרות.

**סטטוס:** לפני השקה. אין עדיין לקוחות. דף נחיתה עם PIN gate (קוד 2111 — לאימות) חוסם כניסה ציבורית. `DRY_RUN` דלוק כברירת מחדל (אין שליחות SMS/push אמיתיות עד כיבוי).

## סטאק
- **Backend:** Node.js (>=20) + Fastify 4, ESM
- **DB:** SQLite (better-sqlite3), קובץ ב-`data/`
- **Auth:** OTP למארחים (jsonwebtoken) — נשלח ב-SMS
- **SMS:** SMS4Free עם נפילה ל-Textbelt (`services/sms.js`)
- **Push:** web-push (VAPID)
- **מפות/geocoding:** `services/geocoding.js` + Google Maps key (אופציונלי)
- **Dashboard:** shared-dashboard מקומי ב-`lib/shared/`
- **Frontend:** Vanilla JS + PWA (manifest + service worker)
- **Port:** 3011

## הרצה
```bash
npm install
cp .env.example .env    # ערוך משתנים (ראה README לטבלה מלאה)
npm run dev             # פיתוח (nodemon)
npm start               # פרודקשן
npm test                # tests/run.js
```
מאזין על `0.0.0.0:3011` (או `PORT`).

## כתובות (server.js)
- `/` — דף נחיתה (`landing.html`, מאחורי PIN gate)
- `/app` — ממשק מחפש המחסה + מפה (ללא התחברות)
- `/host` — פאנל מארח (התחברות OTP)
- `/admin` — דשבורד ניהול (`admin.html`)  ← **שים לב: הועבר מ-`/`**
- `/api/config`, `/api/geocode`, `/api/streets/search` — API ציבורי
- `/api/database/*` — database browser (shared-dashboard) — **מוגן ב-adminGuard**

## אבטחה (עודכן 2026-07-06)
- `services/admin/adminGuard.js` — preHandler שמאשר session token של הדשבורד (Bearer) או `x-admin-secret`.
  מוחל על: `/api/admin/*`, `/api/alerts/test|stop|cities`, וכל `/api/database/*`.
- ללא `ADMIN_SECRET` ב-env → ה-guard פתוח עם אזהרה בלוג (טוב לפיתוח, **חובה להגדיר לפני השקה**).
- `JWT_SECRET` ייעודי (fallback ל-`ADMIN_SECRET`). בלי אף אחד — secret אקראי per-boot וטוקני מארחים נפסלים ב-restart.
- OTP: ולידציית נייד ישראלי, rate-limit per phone (מדלג ב-DRY_RUN), הגבלת ניסיונות verify.
- `MODEL-TASKS.md` — עבודה שנשארה, ממופה למודל מתאים (Haiku/Sonnet/Fable).

## נתיבי מפתח
```
server.js                       — נקודת כניסה, רישום כל ה-routes + TABLE_CONSUMERS/SOURCES/SCAN_FILES לדשבורד
core/config.js                  — קונפיג סביבה (port, dryRun, push, alerts.monitoredCities…)
core/logger.js                  — pino
services/db.js                  — SQLite + סכמה (hosts, alerts, shelter_activations, seeker_events, push_subscriptions, otp_codes, app_settings)
services/geocoding.js           — geocoding + חיפוש רחובות
services/sms.js                 — SMS (SMS4Free → Textbelt fallback)
services/auth/authRoutes.js     — OTP למארחים
services/shelters/shelterRoutes.js — CRUD ממ"דים + הפעלה/כיבוי + חיפוש קרבה
services/alerts/alertPoller.js  — תשאול פיקוד העורף (poll interval, auto-deactivate)
services/alerts/alertHandler.js — טיפול באזעקה + registerAlertRoutes
services/push/pushService.js + pushRoutes.js — Web Push
services/admin/adminRoutes.js   — dashboardProviders
lib/shared/                     — shared-dashboard (routes + public)
public/                         — landing.html, app.html, host.html, admin.html, js/, css/, PWA
data/                           — DB + קאש
```
הערה: `public/index.html` קיים אך לא מוגש דרך route — כנראה שריד ישן (לאימות/למחיקה).

## פיקוד העורף
`alertPoller` מתשאל `https://www.oref.org.il/WarningMessages/alert/alerts.json` כל `ALERT_POLL_INTERVAL` (ברירת מחדל 3000ms), מסנן לפי `MONITORED_CITIES` (ברירת מחדל: תל מונד). התגובה מגיעה עם BOM — נעשה strip לפני `JSON.parse`. הפעלות ממ"ד מבוטלות אוטומטית אחרי `ALERT_AUTO_DEACTIVATE_MIN` דקות (ברירת מחדל 10) דרך `setTimeout`; בנוסף `sweepStaleAlerts` רץ כל דקה כ-backstop למקרה restart שאיבד את הטיימר.

## שערי אישור / זהירות
- `DRY_RUN=0` מפעיל שליחת SMS ו-push אמיתיים — לא לכבות בלי אישור ג'ון (פעולה החוצה + עלות SMS).
- קריאות ל-oref הן read-only ובטוחות; שליחת OTP/התראות = פעולה החוצה.
