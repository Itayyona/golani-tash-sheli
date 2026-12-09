"""קובץ בדיקה נפרד לכל שפה: עברית מול תרגום, סטטוס, הצעה והערות + לשונית מונחים."""
import json,re,sys
sys.path.insert(0,'/home/claude/tash-app/i18n')
src=open('/home/claude/tash-app/i18n/review_sheet.py',encoding='utf-8').read()
exec(src.split('wb=Workbook()')[0])          # rows, R, d, where() – כמו בקובץ המקורי
import ui_tr, lone_tr, glossary
from openpyxl import Workbook
from openpyxl.styles import Font, Alignment, PatternFill
from openpyxl.worksheet.datavalidation import DataValidation
NR=json.load(open('/tmp/new_rows.json'))[0]['rows']
for r in NR:
    if r[1]=='ממשק – ערך בתוך משפט': rows.append((r[1],'',r[3],ui_tr.INNER[r[3]]))
msg=[r for r in NR if r[1]=='הודעה שנבנית בקוד']
assert len(msg)==len(ui_tr.MSG)==13
for r,(k,v) in zip(msg,ui_tr.MSG.items()):
    rows.append(('הודעה שנבנית בקוד','{t}, {d}, {e}, {n} = ערך שמשתנה',r[3],tuple(re.sub(r'</?b>','**',x) for x in v)))
rows=[(a,w,he if he else '(לבקשה הזו אין מילות חיפוש בעברית – אלה מילים שעוזרות למצוא אותה בחיפוש בשפה הזו)',v) for a,w,he,v in rows]
# בדיקות שלמות
for a,w,he,v in rows:
    assert he and all(isinstance(x,str) and x for x in v),(a,he)
LANGS=(('en','English','אנגלית',1),('ru','Русский','רוסית',2),('fr','Français','צרפתית',3))
HDR=['#','אזור','איפה באפליקציה','עברית (מקור)','תרגום','סטטוס','הצעה לתיקון','הערות']
W=[6,16,34,55,55,14,40,30]
HEAD=PatternFill('solid',fgColor='EFE6D8')
for code,name,heb,gi in LANGS:
    wb=Workbook(); ws=wb.active; ws.title='הסבר'; ws.sheet_view.rightToLeft=True
    info=[f'בדיקת תרגום ל{heb} – "הת"ש שלי", שלב 1 (טיוטה)','',
     f'בלשונית "{name}" יש {len(rows)} שורות. בכל שורה: הטקסט בעברית (המקור והגרסה המחייבת) והתרגום ל{heb}.',
     'מה עושים: קוראים את התרגום, ובעמודה "סטטוס" בוחרים: מאושר / לתיקון / לא בטוח/ה.',
     'אם צריך תיקון – כותבים בעמודה "הצעה לתיקון" את הנוסח הנכון, ובעמודה "הערות" למה.',
     'מה בודקים: שהמשמעות זהה לעברית, שהמספרים, הסכומים והימים זהים בדיוק, ושהשפה ברורה וטבעית לחייל/ת.',
     'מונחים: המונח העברי בתעתיק + הסבר בסוגריים בפעם הראשונה. הרשימה בלשונית "מונחים" – כדאי לעבור עליה קודם.',
     '"{1}", "{2}", "{t}", "{d}", "{e}", "{n}" הם ערכים שמתחלפים (מספר, תאריך, שם בקשה) – לא לתרגם ולא למחוק אותם.',
     '** מסמן טקסט מודגש באפליקציה.',
     'אפשר לראות את התרגום באפליקציה עצמה: https://6b19ad075b838695405d526e--golani-tash-sheli.netlify.app/?lang='+code,
     'אין לפרסם את התרגום לציבור לפני אישור צוות מרכז הפרט. בסיום – מחזירים את הקובץ לדנה.']
    for i,t in enumerate(info,1): ws.cell(i,1,t).alignment=Alignment(wrap_text=True,vertical='top')
    ws['A1'].font=Font(bold=True,size=14); ws.column_dimensions['A'].width=110
    s=wb.create_sheet(name); s.sheet_view.rightToLeft=True; s.append(HDR)
    for c in s[1]: c.font=Font(bold=True); c.fill=HEAD
    for i,(a,w,he,v) in enumerate(rows,1): s.append([i,a,w,he,v[gi-1],'ממתין','',''])
    for i,wd in enumerate(W): s.column_dimensions['ABCDEFGH'[i]].width=wd
    for row in s.iter_rows(min_row=2):
        for c in row: c.alignment=Alignment(wrap_text=True,vertical='top')
        row[4].alignment=Alignment(wrap_text=True,vertical='top',horizontal='left')
    dv=DataValidation(type='list',formula1='"ממתין,מאושר,לתיקון,לא בטוח/ה"',allow_blank=False); s.add_data_validation(dv); dv.add(f'F2:F{len(rows)+1}')
    s.freeze_panes='A2'; s.auto_filter.ref=f'A1:H{len(rows)+1}'
    g=wb.create_sheet('מונחים'); g.sheet_view.rightToLeft=True
    g.append(['עברית',name,'הסבר','הצעה לתיקון'])
    for c in g[1]: c.font=Font(bold=True); c.fill=HEAD
    for t in glossary.TERMS: g.append([t[0],t[gi],t[4] or None,None])
    for i,wd in enumerate([30,55,45,40]): g.column_dimensions['ABCD'[i]].width=wd
    for row in g.iter_rows(min_row=2):
        for c in row: c.alignment=Alignment(wrap_text=True,vertical='top')
        row[1].alignment=Alignment(wrap_text=True,vertical='top',horizontal='left')
    wb.active=1
    out=f'/home/claude/i18n/review/tash-review-{code.upper()}.xlsx'; wb.save(out); print(out,len(rows),'rows,',len(glossary.TERMS),'terms')
