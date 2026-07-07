# משימות פתוחות — לפי מודל מתאים

> נכתב 2026-07-06. אחרי סבב חיזוק אבטחה/יציבות ב-backend (Fable). הרשימה למטה היא עבודה
> שנשארה, ממופה למודל הזול ביותר שמתאים לה — לפי ההנחיה ב-`../CLAUDE.md` (חיסכון בטוקנים).
>
> **הבחנה:** משימות read-only/מכניות → Haiku. refactor/כתיבת קוד בינונית → Sonnet.
> ניתוח עמוק רב-שלבי או החלטות ארכיטקטורה → Fable/הסשן.

---

## מה כבר בוצע (Fable, סבב זה)

תיקוני backend שנכנסו — לא לחזור עליהם:

1. **באג זמנים ב-SQLite** — הסכימה שומרת `%Y-%m-%dT%H:%M:%SZ` אבל שאילתות השוו מול
   `datetime('now')` (פורמט שונה → השוואת מחרוזות שגויה). תוקן ב-OTP expiry ובספירת
   `seekersOnWay`. גם `expires_at` נכתב עכשיו דרך `strftime` במקום `Date.toISOString()`.
2. **alertPoller** — הוספת strip ל-BOM לפני `JSON.parse` (אחרת אזעקה אמיתית נראית כ"אין אזעקות"),
   הגנה מפני התאמת עיר ריקה שתופסת הכל, שימוש ב-`config.alerts.autoDeactivateMinutes` במקום 10 קבוע,
   ו-`sweepStaleAlerts` תקופתי שסוגר אזעקות תקועות אחרי restart (ה-`setTimeout` אבד ב-restart).
3. **auth** — `JWT_SECRET` ייעודי עם fallback ל-`ADMIN_SECRET` ואזהרה + secret אקראי אם חסר;
   `randomInt`/`randomBytes` במקום `Math.random`; ולידציית נייד ישראלי (`^05\d{8}$`);
   rate-limit ל-send-otp per phone (מדלג ב-DRY_RUN); הגבלת ניסיונות verify כושלים; ניקוי OTP ישנים.
4. **הגנת admin** — `services/admin/adminGuard.js` חדש (מקבל session token של הדשבורד או
   `x-admin-secret`). מוחל על `/api/admin/*`, `/api/alerts/test|stop|cities`, וכל `/api/database/*`
   (שחשף טבלאות מלאות כולל טלפוני מארחים). `registerSharedRoutes` מקבל עכשיו `adminSecret`.
5. **טסטים** — עודכנו לשלוח auth ל-endpoints המוגנים; נוספו בדיקות ל-401 על סוד שגוי ולדחיית נייד לא תקין. 32/32 עוברים.

---

## Haiku — משימות מכניות / read-only

- **ניקוי `public/index.html`**: כרגע stub שמפנה ל-`/landing`. לוודא ששום קובץ/route לא תלוי בו ואז למחוק, או להשאיר כ-redirect מכוון. (בדיקה: `grep -rn "index.html" public server.js`).
- **סריקת עקביות `.env.example` מול הקוד**: לוודא שכל `process.env.X` שמוזכר בקוד קיים ב-`.env.example` (למשל `HUB_URL`, `RAILWAY_VOLUME_MOUNT_PATH`). לדווח פערים בלבד, לא לשנות ערכים.
- **בדיקת קישורי vendor**: לוודא ש-`public/vendor/leaflet/*` נטענים מ-app.html ושאין CDN חיצוני שנחסם ע"י ה-CSP ב-`lib/shared/security.js`.

## Sonnet — refactor / כתיבת קוד בינונית

- **איחוד `authHeaders()` בפרונטאנד**: כרגע כל טאב (`hosts-tab.js`, `map-tab.js`, `stats-tab.js`, `alerts-tab.js`, `shelters-tab.js`) חוזר על `Bearer ${localStorage.getItem('sd_auth_token')}`. לחלץ helper משותף ל-`public/js/` ולהשתמש בכולם. (זהירות: לא לשבור את החוזה מול ה-endpoints המוגנים שנוספו).
- **הרחבת חבילת הטסטים** (`tests/run.js`): להוסיף כיסוי ל-(א) rate-limit של send-otp כשלא ב-DRY_RUN; (ב) `sweepStaleAlerts` — הכנסת alert ישן ידנית ווידוא סגירה; (ג) push subscribe ללא auth → 401. מבנה קיים: `test(name, async fn)` + `assert`.
- **הודעת שגיאה ידידותית ב-app.html** כשה-geolocation נדחה או נכשל — כרגע צריך לבדוק את ה-flow. לקרוא `public/app.html` (907 שורות) ולוודא UX סביר בכשל מיקום.
- **DRY_RUN banner בדשבורד**: כשהמערכת ב-DRY_RUN, להציג באנר ב-`/admin` שמזכיר שלא נשלחים SMS/push אמיתיים. הנתון כבר קיים ב-`config.dryRun`; לחשוף דרך provider ולהציג ב-adapter.

## Fable / הסשן — דורש שיקול דעת

- **בחירת ספק SMS לפרודקשן**: כרגע SMS4Free→Textbelt. לפני `DRY_RUN=0` צריך החלטה של ג'ון על ספק, sender, ותקציב. **פעולה החוצה + עלות — לא לבצע בלי אישור.**
- **ריבוי ערים אמיתי**: יש טבלת `cities` ו-endpoints, אבל ה-poller מסנן רק לפי `MONITORED_CITIES` מה-env. לתכנן איך `cities` ב-DB והקונפיג משתלבים (source of truth אחד) לפני הרחבה מעבר לתל מונד.
- **התנהגות `deactivateAlert` גורפת**: כרגע סוגר *כל* מארח פעיל (`UPDATE hosts SET is_active=0 WHERE is_active=1`), לא רק מארחים של האזעקה הספציפית. עם ריבוי אזעקות/ערים במקביל זה יסגור מארחים של אזעקה אחרת. דורש עיצוב מחדש לפני ריבוי ערים.
