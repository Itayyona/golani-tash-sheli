"""קובץ בדיקה נפרד לכל שפה: עברית מול תרגום, סטטוס, הצעה והערות + לשונית מונחים."""
import json,re,sys
import re as _re
_bp=open('/home/claude/tash-app/i18n/build_packs.py',encoding='utf-8').read()
exec("NB,NNB='\u00a0','\u202f'\n"+"def typo"+_bp.split('def typo',1)[1].split('\n# ----',1)[0])   # אותה טיפוגרפיה כמו באפליקציה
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
# --- עדיפות: חובה + ממשק כללי (א) מול קבע (ב). המספור (#) נשמר כמו בקובץ המלא (912) ---
import ru_edit
IT=ru_edit._items(); assert len(IT)==len(rows)==912
KEVA_UI=set([426,427,461,466,467,538,540,542,607,766,775,785,787,789,792,804,811,866]+list(range(659,680))+list(range(817,849)))
def is_keva(n):
    f,p,v=IT[n-1]
    return False
KEVA=[n for n in range(1,913) if is_keva(n)]
_d=json.load(open('/home/claude/golani-tash-sheli/data.json',encoding='utf-8'))
hetitle={r['id']:r['title'] for r in _d['requests']}; hesum={r['id']:r['summary'] for r in _d['requests']}
W=[6,16,34,55,55,14,40,30]
HEAD=PatternFill('solid',fgColor='EFE6D8')
for code,name,heb,gi in LANGS:
    wb=Workbook(); ws=wb.active; ws.title='הסבר'; ws.sheet_view.rightToLeft=True
    import full_tr, short_tr
    _flat={('s'+k):v for k,v in json.load(open('/tmp/full7_flat.json',encoding='utf-8')).items()}
    SR=[('בקשה – תרגום מלא (שלב 2)',k,_flat[k],v) for k,v in full_tr.T.items()]
    for rid,f in short_tr.S.items():
        SR.append(('בקשה – תרגום מקוצר',rid+' / כותרת',hetitle[rid],f['title']))
        SR.append(('בקשה – תרגום מקוצר',rid+' / תקציר',hesum[rid],f['summary']))
    import importlib.util as _u; _sp=_u.spec_from_file_location('bp_meta','/home/claude/tash-app/i18n/build_packs.py')
    _src=open('/home/claude/tash-app/i18n/build_packs.py',encoding='utf-8').read(); _META=eval(_src.split('META=',1)[1].split('\n}\n',1)[0]+'\n}')
    SR.append(('ממשק','הודעה מעל תוכן קבע שלא תורגם','התוכן הזה מוצג בעברית בלבד.',(_META['en']['kevaHebrew'],_META['ru']['kevaHebrew'],_META['fr']['kevaHebrew'])))
    SR.append(('בקשה – תרגום מקוצר','הודעה בכרטיס','תורגמו רק הכותרת והתקציר. הפרטים המלאים בהמשך בעברית. מש"קית הת"ש תעזור לך בבקשה.',(short_tr.NOTE['en'],short_tr.NOTE['ru'],short_tr.NOTE['fr'])))
    info=[f'בדיקת תרגום ל{heb} – "הת"ש שלי", שלב 1 (טיוטה)','',
     f'בלשונית "{name}" ({912+len(SR)} שורות): הממשק של האפליקציה, השאלות הנפוצות, והבקשות שמתורגמות במלואן – בחובה: חיילים בודדים וזכאי סיוע, איך מגישים בקשת ת"ש, סיוע כלכלי ותשמ"ש; בקבע: רק בודד/ה שנכנס/ת לקבע.',
     f'שורות 913–{912+len(full_tr.T)}: התרגום המלא החדש (איך מגישים, סיוע כלכלי, תשמ"ש). אחריהן: תרגום מקוצר (כותרת ותקציר בלבד) של שאר בקשות החובה, ובסוף שתי הודעות שמוצגות באפליקציה.',
     'שאר תוכן הקבע לא מתורגם ומוצג בעברית, ולכן הוא לא בקובץ. רכיבי הממשק (תפריטים, כפתורים, כותרות) מתורגמים בכל המסכים, ולכן הם בקובץ.',
     f'בכל שורה: הטקסט בעברית (המקור והגרסה המחייבת) והתרגום ל{heb}. המספור (#) קבוע, כדי שאפשר יהיה להחזיר תיקונים לפי מספר שורה.',
     'מה עושים: קוראים את התרגום, ובעמודה "סטטוס" בוחרים: מאושר / לתיקון / לא בטוח/ה.',
     'אם צריך תיקון – כותבים בעמודה "הצעה לתיקון" את הנוסח הנכון, ובעמודה "הערות" למה.',
     'מה בודקים: שהמשמעות זהה לעברית, שהמספרים, הסכומים והימים זהים בדיוק, ושהשפה ברורה וטבעית לחייל/ת.',
     'מונחים: המונח העברי בתעתיק + הסבר בסוגריים בפעם הראשונה. הרשימה בלשונית "מונחים" – כדאי לעבור עליה קודם.',
     '"{1}", "{2}", "{t}", "{d}", "{e}", "{n}" הם ערכים שמתחלפים (מספר, תאריך, שם בקשה) – לא לתרגם ולא למחוק אותם.',
     '** מסמן טקסט מודגש באפליקציה.',
     'אפשר לראות את התרגום באפליקציה עצמה: https://6b1abde1f5b18036ab03c47c--golani-tash-sheli.netlify.app/?lang='+code,
     'אין לפרסם את התרגום לציבור לפני אישור צוות מרכז הפרט. בסיום – מחזירים את הקובץ לדנה.']
    for i,t in enumerate(info,1): ws.cell(i,1,t).alignment=Alignment(wrap_text=True,vertical='top')
    ws['A1'].font=Font(bold=True,size=14); ws.column_dimensions['A'].width=110
    import short_tr
    for title,ns,fill in ((name,[n for n in range(1,913) if n not in KEVA],None),):
        s=wb.create_sheet(title); s.sheet_view.rightToLeft=True; s.append(HDR)
        for c in s[1]: c.font=Font(bold=True); c.fill=HEAD
        for n in ns:
            a,w,he,v=rows[n-1]; s.append([n,a,w,he,typo(code,v[gi-1]),'ממתין','',''])
        if fill is None:
            for k,(a,w,he,v) in enumerate(SR,913): s.append([k,a,w,he,typo(code,v[gi-1]),'ממתין','',''])
            ns=list(ns)+list(range(913,913+len(SR)))
        for i,wd in enumerate(W): s.column_dimensions['ABCDEFGH'[i]].width=wd
        for row in s.iter_rows(min_row=2):
            for c in row:
                c.alignment=Alignment(wrap_text=True,vertical='top')
                if fill: c.fill=fill
            row[4].alignment=Alignment(wrap_text=True,vertical='top',horizontal='left')
        dv=DataValidation(type='list',formula1='"ממתין,מאושר,לתיקון,לא בטוח/ה"',allow_blank=False); s.add_data_validation(dv); dv.add(f'F2:F{len(ns)+1}')
        s.freeze_panes='A2'; s.auto_filter.ref=f'A1:H{len(ns)+1}'
    g=wb.create_sheet('מונחים'); g.sheet_view.rightToLeft=True
    g.append(['עברית',name,'הסבר','הצעה לתיקון'])
    for c in g[1]: c.font=Font(bold=True); c.fill=HEAD
    for t in glossary.TERMS: g.append([t[0],t[gi],t[4] or None,None])
    for i,wd in enumerate([30,55,45,40]): g.column_dimensions['ABCD'[i]].width=wd
    for row in g.iter_rows(min_row=2):
        for c in row: c.alignment=Alignment(wrap_text=True,vertical='top')
        row[1].alignment=Alignment(wrap_text=True,vertical='top',horizontal='left')
    wb.active=1
    out=f'/home/claude/i18n/review/v2/tash-review-{code.upper()}.xlsx'; wb.save(out); print(out,912+len(SR),'rows,',len(glossary.TERMS),'terms')
