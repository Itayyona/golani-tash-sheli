"""בונה את חבילות השפה: i18n/en.json, ru.json, fr.json מתוך המילון, הבלוקים, התבניות ותרגומי התוכן."""
import json,os,re,sys
sys.path.insert(0,os.path.dirname(__file__))
import ui_tr, lone_tr, short_tr, full_tr
out=sys.argv[1]
norm=lambda s:re.sub(r'\s+',' ',s).strip()
META={
 'en':{'kevaHebrew':'This content is available in Hebrew only.','notice':'<b>Draft translation</b> – pending review by the Golani Personnel Center. The Hebrew version is the binding one.',
       'hebrewOnly':'This request is not translated yet – it appears in Hebrew.'},
 'ru':{'kevaHebrew':'Этот раздел доступен только на иврите.','notice':'<b>Черновой перевод</b> – ожидает проверки Мерказ Прат Голани (центр поддержки военнослужащих бригады «Голани»). Обязательной является версия на иврите.',
       'hebrewOnly':'Эта заявка ещё не переведена – она показана на иврите.'},
 'fr':{'kevaHebrew':'Ce contenu est disponible uniquement en hébreu.','notice':'<b>Traduction provisoire</b> – en attente de validation par le Centre du personnel de Golani. Seule la version en hébreu fait foi.',
       'hebrewOnly':"Cette demande n'est pas encore traduite – elle s'affiche en hébreu."},
}

NB,NNB='\u00a0','\u202f'
def typo(L,x):
    """טיפוגרפיה לפי שפה: רווח לא שביר לפני ₪, פסיק עשרוני ברוסית, רווחים לא שבירים בצרפתית."""
    if isinstance(x,dict): return {k:typo(L,v) for k,v in x.items()}
    if isinstance(x,list): return [typo(L,v) for v in x]
    if not isinstance(x,str): return x
    if L=='en':
        x=re.sub(r'(\d[\d,.]*) ₪', r'₪\1', x)   # באנגלית הסמל לפני המספר: ₪150
    if L in('en','fr'):
        x=re.sub(r"(?<=[A-Za-z\u00c0-\u00ff])'(?=[A-Za-z\u00c0-\u00ff])", '\u2019', x)
        if L=='en': x=re.sub(r"(?<=s)'(?=[\s,.;:)\]])", '\u2019', x)
    x=re.sub(r'(\d|\}) ₪', r'\1'+NB+'₪', x)
    if L=='ru':
        x=re.sub(r'(\d),(\d{3})(?!\d)', r'\1'+NB+r'\2', x)
        x=re.sub(r'(\d)\.(\d{2})(?=\u00a0₪)', r'\1,\2', x)
    if L=='fr':
        x=re.sub(r'(\d) (\d{3})(?!\d)', r'\1'+NNB+r'\2', x)
        x=re.sub(r' ([?!;])', NNB+r'\1', x)
        x=re.sub(r' :', NB+':', x)
        x=x.replace('« ','«'+NB).replace(' »',NB+'»')
        x=re.sub(r'(\d) %', r'\1'+NB+'%', x)
    return x

# ---- חיפוש ברוסית: מילות חיפוש מהמילון המרכזי (ru_terms) לכל בקשה שהמונח מופיע בכותרת/בתקציר שלה ----
import ru_terms
DATA=os.environ.get('TASH_DATA','/home/claude/golani-tash-sheli/data.json')
LAT=dict(zip('абвгдеёжзийклмнопрстуфхцчшщъыьэюя',['a','b','v','g','d','e','e','zh','z','i','y','k','l','m','n','o','p','r','s','t','u','f','h','tz','ch','sh','sh','','y','','e','yu','ya']))
def lat(w): return ''.join(LAT.get(c,c) for c in w.lower())
EXTRA_EN={'tash_betouch':['tash betouch'],'keva_betouch':['keva betouch'],'beit_hahayal':['beit hahayal'],'merkaz_bodedim':['lone soldier center'],
          'heter_avoda':['heter avoda pratit','heter avoda'],'hasar_oref':['hasar oref mishpachti','hasar oref'],'tavei_kniya':['tavei kniya'],
          'zakai_siyua':['zakai siyua'],'dirat_alach':['dirat alach'],'template_horim':['template horim'],'hayal_boded':['lone soldier'],'hufsha':['hufsha meyuchedet']}
# מונחים כלליים מדי (מופיעים כמעט בכל בקשה) – לא מוסיפים אותם אוטומטית, כדי שלא יופיעו תוצאות לא רלוונטיות
SKIP={'tash','my_tash','staff','tzahal','katzin','hova','keva','mashakit','ktzinat','tash_betouch','keva_betouch','mofet','mashan','nagad','sgan_aluf','aatz','doch1','poked','kamashap','aka','merkaz_prat','hoger'}
TITLE_ONLY={'hufsha'}
def term_words(t):
    w=[t['ru'].lower()]+[x.lower() for x in t['ru_search']]+t['he_search']
    w+=[lat(t['ru'])]+EXTRA_EN.get(t['id'],[])
    if 'ё' in ' '.join(w): w+=[x.replace('ё','е') for x in w]
    return w
def ru_search_kw(kw):
    reqs=json.load(open(DATA,encoding='utf-8'))['requests']
    out={k:list(v) for k,v in kw.items()}
    for r in reqs:
        if r.get('track')=='קבע' and not r['id'].startswith('k-lone'): continue   # בקבע מתורגם רק בודד/ה שנכנס/ת לקבע
        title=str(r.get('title') or ''); summ=str(r.get('summary') or '')
        add=[]
        for t in ru_terms.TERMS:
            if t['id'] in SKIP: continue
            txt=title if t['id'] in TITLE_ONLY else title+' '+summ
            if re.search(t['he_re'],txt): add+=term_words(t)
        if not add: continue
        cur=out.setdefault(r['id'],[]); seen={x.lower() for x in cur}
        for w in add:
            if w.lower() not in seen: cur.append(w); seen.add(w.lower())
    return out
# ---- בקבע מתורגם רק התוכן לבודד/ה שנכנס/ת לקבע (lone_tr). שאר תוכן הקבע לא מתורגם ומוצג בעברית ----
_reqs=json.load(open(DATA,encoding='utf-8'))
KEVA_IDS={r['id'] for r in _reqs['requests'] if r.get('track')=='קבע'}
_hcats={r.get('category') for r in _reqs['requests'] if r.get('track')!='קבע'}
KEVA_CATS={r.get('category') for r in _reqs['requests'] if r.get('track')=='קבע'}-_hcats
KEVA_FAQ={f['q'] for f in _reqs.get('faq',[]) if f.get('track')=='קבע'}
os.makedirs(out,exist_ok=True)
for i,L in enumerate(('en','ru','fr')):
    req={}
    for path,v in lone_tr.T.items():
        rid,p=path.split('/',1)
        req.setdefault(rid,{})[p]=v[i]
    # תרגום מלא – שלב 2 (חובה: איך מגישים, סיוע כלכלי, תשמ"ש)
    for path,v in full_tr.T.items():
        rid,p=path.split('/',1); req.setdefault(rid,{})[p]=v[i]
    # תרגום מקוצר: כותרת ותקציר בלבד (שאר הכרטיס בעברית)
    for rid,f in short_tr.S.items():
        assert rid not in req, rid
        req[rid]={'title':f['title'][i],'summary':f['summary'][i],'_short':1}
    kw={rid:[w.strip() for w in v[i].split(',') if w.strip()] for rid,v in lone_tr.KW.items()}
    if L=='ru': kw=ru_search_kw(kw)
    # ביטויי חיפוש חופשי (search_kw.py) – לפי צרכים קיימים ב-data.json
    import json as _json, search_kw as _skw
    _needs={n['id']:n for n in _json.load(open('/home/claude/golani-tash-sheli/data.json',encoding='utf-8'))['needs']}
    for _nid,_ph in _skw.NEED_PHRASES.items():
        for _rid in list(dict.fromkeys((_needs[_nid].get('sadir') or [])+(_needs[_nid].get('keva') or []))):
            kw.setdefault(_rid,[])
            for _w in _ph[L]:
                if _w not in kw[_rid]: kw[_rid].append(_w)
    intros={k:v[i] for k,v in lone_tr.INTROS.items()}
    faq={k:{'q':v[i][0],'a':v[i][1]} for k,v in lone_tr.FAQ.items()}
    pack={'lang':L,'meta':dict(META[L],shortNote=short_tr.NOTE[L]),
      'ui':{norm(k):v[i] for k,v in ui_tr.UI.items()},
      'blocks':{norm(k):v[i] for k,v in ui_tr.BLOCKS.items()},
      'patterns':[[p,v[i]] for p,v in ui_tr.PATTERNS],
      'inner':{k:v[i] for k,v in ui_tr.INNER.items()},
      'req':req,'msg':{k:v[i] for k,v in ui_tr.MSG.items()},'kw':kw,'intros':intros,'faq':faq}
    for k in ('meta','ui','blocks','inner','req','faq','intros','msg'): pack[k]=typo(L,pack[k])
    pack['patterns']=[[p,typo(L,t)] for p,t in pack['patterns']]
    json.dump(pack,open(f'{out}/{L}.json','w',encoding='utf-8'),ensure_ascii=False,separators=(',',':'))
    print(L,len(pack['ui']),'ui',len(req),'requests',os.path.getsize(f'{out}/{L}.json'),'bytes')
