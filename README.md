# מגן שכן — Magen Shachen

אפליקציה לשיתוף מרחבים מוגנים בעת חירום: מארחים רושמים את הממ"ד הפרטי שלהם כפנוי בזמן אזעקה, ומחפשי מחסה מוצאים על מפה את המקלט הזמין הקרוב ביותר (כמו פנגו, אבל לממ"דים).

## טכנולוגיות

- **Backend:** Node.js (>=20) + Fastify 4, ESM
- **Database:** SQLite (better-sqlite3)
- **Auth:** OTP למארחים (jsonwebtoken)
- **Push:** web-push (VAPID)
- **SMS:** SMS4Free עם נפילה ל-Textbelt
- **מפות:** Leaflet / Google Maps
- **Logger:** pino + pino-pretty
- **Frontend:** Vanilla JS, PWA (manifest + service worker)
- **Dashboard:** shared-dashboard (lib/shared)
- **Port:** 3011

## התקנה והרצה

```bash
npm install
cp .env.example .env   # ערוך את המשתנים (ראה למטה)
npm run dev            # פיתוח עם nodemon
npm start              # פרודקשן
npm test               # הרצת tests/run.js
```

האפליקציה תאזין על `0.0.0.0:3011` (או על `PORT` מה-env).

### משתני סביבה (`.env`)

| משתנה | תיאור |
|-------|-------|
| `PORT` | פורט השרת (ברירת מחדל 3011) |
| `ADMIN_SECRET` | סוד לגישת אדמין |
| `TIMEZONE` | אזור זמן (Asia/Jerusalem) |
| `DRY_RUN` | מצב יבש ללא שליחות אמיתיות |
| `VAPID_PUBLIC_KEY` / `VAPID_PRIVATE_KEY` / `VAPID_EMAIL` | מפתחות Web Push (`npx web-push generate-vapid-keys`) |
| `SMS4FREE_KEY` / `SMS4FREE_USER` / `SMS4FREE_PASS` / `SMS4FREE_SENDER` | חשבון SMS4Free |
| `TEXTBELT_KEY` | מפתח Textbelt (נפילה) |
| `GOOGLE_MAPS_KEY` | מפתח Google Maps (אופציונלי) |
| `MONITORED_CITIES` | ערים לניטור אזעקות (ברירת מחדל: תל מונד) |
| `ALERT_POLL_INTERVAL` | תדירות תשאול פיקוד העורף במ"ש (ברירת מחדל 3000) |
| `ALERT_AUTO_DEACTIVATE_MIN` | דקות עד ביטול אוטומטי של הפעלת ממ"ד |

## כתובות עיקריות

- `/` — דף נחיתה (landing.html)
- `/app` — ממשק מחפש המחסה, מפה (ללא התחברות)
- `/host` — פאנל מארח (התחברות OTP)
- `/admin` — דשבורד ניהול
- `/api/config`, `/api/geocode`, `/api/streets/search` — API ציבורי

## מבנה הפרויקט

```
server.js                       — נקודת כניסה (Fastify)
core/config.js                  — קונפיגורציית סביבה
core/logger.js                  — לוגר pino
services/db.js                  — SQLite + סכמה
services/geocoding.js           — geocoding וחיפוש רחובות
services/sms.js                 — שליחת SMS
services/admin/                 — ספקי דשבורד
services/auth/                  — התחברות OTP למארחים
services/shelters/              — ניהול ממ"דים + חיפוש קרבה
services/alerts/                — תשאול פיקוד העורף + טיפול באזעקות
services/push/                  — התראות Web Push
lib/shared/                     — shared-dashboard (דשבורד, database browser)
public/                         — landing/app/host/admin, PWA, JS, CSS, vendor
data/                           — מסד הנתונים והקאש
tests/                          — בדיקות (run.js)
```

## אזעקות פיקוד העורף

ה-poller מתשאל את `https://www.oref.org.il/WarningMessages/alert/alerts.json` כל ~3 שניות ומסנן אזעקות עבור הערים המוגדרות ב-`MONITORED_CITIES`. הפעלות ממ"ד מבוטלות אוטומטית לאחר `ALERT_AUTO_DEACTIVATE_MIN` דקות.
