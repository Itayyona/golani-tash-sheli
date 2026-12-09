# קובצי המקור של התרגום (לא חלק מהאתר)
- `tools/` – קובצי התרגום והבנייה: `ui_tr.py`, `lone_tr.py` (EN/RU/FR), `ru_terms.py` (מילון רוסית מרכזי), `glossary.py`, `build_packs.py` (בונה את `i18n/*.json` באפליקציה), `ru_edit.py`, `review_files.py`.
- `review/` – קובצי הבדיקה (tash-review-EN/RU/FR.xlsx ו-tash-review-RU-fixed.xlsx).
- `work/` – עבודת הבדיקה לרוסית (9.12.2026): מצב לפני, תיקונים, דוח.
בנייה: `python3 tools/build_packs.py <app>/i18n` ואחר כך עדכון ה-hash באפליקציה.
