"""קובץ בדיקה לדוברי שפת אם: עברית מול תרגום, עם סטטוס והערות."""
import json,re,sys
sys.path.insert(0,'/home/claude/tash-app/i18n')
import ui_tr, lone_tr, glossary
from openpyxl import Workbook
from openpyxl.styles import Font, Alignment, PatternFill
from openpyxl.worksheet.datavalidation import DataValidation
d=json.load(open('/home/claude/golani-tash-sheli/data.json'))
R={r['id']:r for r in d['requests']}
FIELD={'title':'כותרת','summary':'תקציר','eligTitle':'כותרת "מה מגיע"','submitTo':'איפה מגישים','processingTime':'זמן טיפול',
 'validity':'תוקף','notes':'הערות','routeTo':'שורת "למי פונים"'}
def where(path):
    rid,p=path.split('/',1); ks=p.split('/'); f=ks[0]
    n=lambda i:str(int(ks[i])+1)
    if f in FIELD: lab=FIELD[f]
    elif f=='eligibility': lab='זכאות '+n(1)
    elif f=='steps': lab='שלב '+n(1)
    elif f=='questions': lab='שאלת סינון '+n(1)+(' – הודעה כשלא עומדים' if ks[2]=='failText' else '')
    elif f=='documents': lab='מסמך '+n(1)+{'name':'','note':' – הערה','cgrp':' – כותרת קבוצה'}[ks[2]]
    elif f=='forms': lab='טופס '+n(1)+{'name':'','note':' – הערה','who':' – מי ממלא'}[ks[2]]
    elif f=='links': lab='קישור '+n(1)
    elif f=='rich': lab='טבלה '+n(2)+(' – כותרת' if ks[3]=='title' else ' – שורה '+n(4)+(' – תווית' if ks[5]=='label' else ''))
    elif f=='calc': lab='מחשבון'+(' – '+ks[1] if ks[1]!='caps' else ' – אזור '+n(2))
    else: lab=p
    return R[rid]['title']+' › '+lab
def src(path):
    rid,p=path.split('/',1); o=R[rid]
    for k in p.split('/'): o=o[int(k)] if isinstance(o,list) else o[k]
    return o
rows=[]  # (אזור, איפה, עברית, (en,ru,fr))
for path,v in lone_tr.T.items(): rows.append(('בקשה', where(path), src(path), v))
for rid,v in lone_tr.KW.items(): rows.append(('מילות חיפוש', R[rid]['title'], ', '.join(R[rid].get('kw',[])), v))
for q,v in lone_tr.FAQ.items():
    a=[f for f in d['faq'] if f['q']==q][0]['a']
    rows.append(('שאלה נפוצה','שאלה',q,tuple(x[0] for x in v))); rows.append(('שאלה נפוצה','תשובה – '+q,a,tuple(x[1] for x in v)))
for k,v in lone_tr.INTROS.items():
    he=d['topicIntros'][k]; rows.append(('פתיח קטגוריה',k+' › כותרת',he['title'],tuple(x['title'] for x in v)))
    for i,l in enumerate(he['lines']): rows.append(('פתיח קטגוריה',k+f' › שורה {i+1}',l,tuple(x['lines'][i] for x in v)))
for k,v in ui_tr.UI.items(): rows.append(('ממשק','',k,v))
for k,v in ui_tr.BLOCKS.items(): rows.append(('ממשק – משפט מלא','',k,tuple(re.sub(r'</?b>','**',x) for x in v)))
for p,v in ui_tr.PATTERNS: rows.append(('ממשק – תבנית','{1}, {2} = ערך שמשתנה',p.strip('^$'),v))
wb=Workbook(); ws=wb.active; ws.title='הסבר'; ws.sheet_view.rightToLeft=True
info=['בדיקת תרגום – "הת"ש שלי", שלב 1 (טיוטה)','',
 'לכל שפה יש לשונית משלה. בכל שורה: הטקסט בעברית (המקור והגרסה המחייבת) והתרגום.',
 'מה עושים: קוראים את התרגום, ובעמודה "סטטוס" בוחרים: מאושר / לתיקון / לא בטוח/ה.',
 'אם צריך תיקון – כותבים בעמודה "הצעה לתיקון" את הנוסח הנכון, ובעמודה "הערות" למה.',
 'מה בודקים: שהמשמעות זהה לעברית, שהמספרים, הסכומים והימים זהים בדיוק, ושהשפה ברורה לחייל/ת.',
 'מונחים: המונח העברי בתעתיק + הסבר בסוגריים בפעם הראשונה (למשל Mashakit Tash (unit welfare NCO)). הרשימה בלשונית "מונחים".',
 '"{1}" ו-"{2}" בשורות התבנית הם ערכים שמתחלפים (מספר, שם בקשה) – לא לתרגם אותם.',
 'שורות של "ממשק – משפט מלא": ** מסמן טקסט מודגש באפליקציה.',
 'אין לפרסם את התרגום לציבור לפני אישור צוות מרכז הפרט.']
for i,t in enumerate(info,1):
    ws.cell(i,1,t).alignment=Alignment(wrap_text=True,vertical='top')
ws['A1'].font=Font(bold=True,size=14); ws.column_dimensions['A'].width=110
HDR=['#','אזור','איפה באפליקציה','עברית (מקור)','תרגום','סטטוס','הצעה לתיקון','הערות']
W=[6,16,34,55,55,14,40,30]
for li,(name,code) in enumerate((('English','en'),('Русский','ru'),('Français','fr'))):
    s=wb.create_sheet(name); s.sheet_view.rightToLeft=True
    s.append(HDR)
    for c in s[1]: c.font=Font(bold=True); c.fill=PatternFill('solid',fgColor='EFE6D8')
    for i,(a,w,he,v) in enumerate(rows,1):
        s.append([i,a,w,he,v[li],'ממתין','',''])
    for i,wd in enumerate(W): s.column_dimensions['ABCDEFGH'[i]].width=wd
    for row in s.iter_rows(min_row=2):
        for c in row: c.alignment=Alignment(wrap_text=True,vertical='top')
        row[4].alignment=Alignment(wrap_text=True,vertical='top',horizontal='left')
    dv=DataValidation(type='list',formula1='"ממתין,מאושר,לתיקון,לא בטוח/ה"',allow_blank=False); s.add_data_validation(dv); dv.add(f'F2:F{len(rows)+1}')
    s.freeze_panes='A2'
g=wb.create_sheet('מונחים'); g.sheet_view.rightToLeft=True
g.append(['עברית','English','Русский','Français','הסבר']); 
for c in g[1]: c.font=Font(bold=True); c.fill=PatternFill('solid',fgColor='EFE6D8')
for t in glossary.TERMS: g.append(list(t))
for i,wd in enumerate([30,40,40,40,40]): g.column_dimensions['ABCDE'[i]].width=wd
out='/home/claude/i18n/review/tash-translation-review-phase1.xlsx'; wb.save(out); print(out,len(rows),'rows per language')
