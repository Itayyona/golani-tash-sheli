"""עריכה מדויקת של העמודה הרוסית בקובצי המקור (lone_tr.py, ui_tr.py) לפי מספר פריט (#) בקובץ הבדיקה.
כל פריט ממופה למיקום שלו בקוד; מוחלף רק הטקסט הרוסי, וכל השאר (עברית, אנגלית, צרפתית, הערות) נשאר כמו שהוא."""
import ast, json, re, sys, importlib
D='/home/claude/tash-app/i18n'
sys.path.insert(0,D)

def _items():
    """רשימת 912 הפריטים בסדר של קובץ הבדיקה: (קובץ, מצביע, עברית, ערכים)."""
    import lone_tr, ui_tr
    importlib.reload(lone_tr); importlib.reload(ui_tr)
    d=json.load(open('/home/claude/golani-tash-sheli/data.json')); R={r['id']:r for r in d['requests']}
    it=[]
    for k,v in lone_tr.T.items(): it.append(('lone_tr.py',('T',k),v))
    for k,v in lone_tr.KW.items(): it.append(('lone_tr.py',('KW',k),v))
    for q,v in lone_tr.FAQ.items():
        it.append(('lone_tr.py',('FAQ',q,0),tuple(x[0] for x in v))); it.append(('lone_tr.py',('FAQ',q,1),tuple(x[1] for x in v)))
    for k,v in lone_tr.INTROS.items():
        it.append(('lone_tr.py',('INTRO',k,'title'),tuple(x['title'] for x in v)))
        for i in range(len(d['topicIntros'][k]['lines'])): it.append(('lone_tr.py',('INTRO',k,i),tuple(x['lines'][i] for x in v)))
    for k,v in ui_tr.UI.items(): it.append(('ui_tr.py',('UI',k),v))
    for k,v in ui_tr.BLOCKS.items(): it.append(('ui_tr.py',('BLOCKS',k),v))
    for i,(p,v) in enumerate(ui_tr.PATTERNS): it.append(('ui_tr.py',('PATTERNS',i),v))
    NR=json.load(open('/tmp/new_rows.json'))[0]['rows']
    for r in NR:
        if r[1]=='ממשק – ערך בתוך משפט': it.append(('ui_tr.py',('INNER',r[3]),ui_tr.INNER[r[3]]))
    for k,v in ui_tr.MSG.items(): it.append(('ui_tr.py',('MSG',k),v))
    return it

def _const(n): return n.value if isinstance(n,ast.Constant) else None

def _ru_node(tree, ptr):
    """מחזיר את צומת ה-AST של המחרוזת הרוסית עבור המצביע (המופע האחרון – זה שקובע בפועל)."""
    kind=ptr[0]; name={'T':'T','KW':'KW','FAQ':'FAQ','INTRO':'INTROS','UI':'UI','BLOCKS':'BLOCKS','PATTERNS':'PATTERNS','INNER':'INNER','MSG':'MSG'}[kind]
    def pick(v):
        if kind in ('T','KW','UI','BLOCKS','INNER','MSG'): return v.elts[1]
        if kind=='FAQ': return v.elts[1].elts[ptr[2]]
        if kind=='INTRO':
            dct=v.elts[1]
            for kk,vv in zip(dct.keys,dct.values):
                if ptr[2]=='title' and _const(kk)=='title': return vv
                if ptr[2]!='title' and _const(kk)=='lines': return vv.elts[ptr[2]]
    hits=[]; plist=[]
    for node in tree.body:
        dicts=[]
        if isinstance(node,ast.Assign) and len(node.targets)==1:
            t=node.targets[0]
            if isinstance(t,ast.Name) and t.id==name:
                if kind=='PATTERNS': plist+=node.value.elts
                elif isinstance(node.value,ast.Dict): dicts.append(node.value)
            elif isinstance(t,ast.Subscript) and isinstance(t.value,ast.Name) and t.value.id==name and _const(t.slice)==ptr[1]:
                hits.append(node.value)
        elif isinstance(node,ast.AugAssign) and isinstance(node.target,ast.Name) and node.target.id==name and kind=='PATTERNS':
            plist+=node.value.elts
        elif isinstance(node,ast.Expr) and isinstance(node.value,ast.Call):
            f=node.value.func
            if kind=='PATTERNS' and isinstance(f,ast.Attribute) and f.attr=='append' and isinstance(f.value,ast.Name) and f.value.id==name:
                plist.append(node.value.args[0])
            if isinstance(f,ast.Attribute) and f.attr=='update' and isinstance(f.value,ast.Name) and f.value.id==name:
                dicts+= [a for a in node.value.args if isinstance(a,ast.Dict)]
        for dct in dicts:
            for k,v in zip(dct.keys,dct.values):
                if _const(k)==ptr[1]: hits.append(v)
    if kind=='PATTERNS': return plist[ptr[1]].elts[1].elts[1]
    if not hits: raise KeyError(ptr)
    return pick(hits[-1])

def apply(edits):
    """edits: {מספר פריט (1-912): טקסט רוסי חדש}. מחזיר כמה הוחלפו."""
    it=_items(); assert len(it)==912, len(it)
    byfile={}
    for n,new in edits.items():
        f,ptr,v=it[n-1]; byfile.setdefault(f,[]).append((ptr,v[1],new))
    done=0
    for f,lst in byfile.items():
        p=f'{D}/{f}'; src=open(p,encoding='utf-8').read()
        lines=src.split('\n'); offs=[0]
        for l in lines: offs.append(offs[-1]+len(l.encode('utf-8'))+1)
        b=src.encode('utf-8'); tree=ast.parse(src)
        spans=[]
        for ptr,old,new in lst:
            nd=_ru_node(tree,ptr)
            s=offs[nd.lineno-1]+nd.col_offset; e=offs[nd.end_lineno-1]+nd.end_col_offset
            assert ast.literal_eval(b[s:e].decode('utf-8'))==old,(ptr,old[:40])
            spans.append((s,e,new))
        for s,e,new in sorted(spans,reverse=True):
            b=b[:s]+json.dumps(new,ensure_ascii=False).encode('utf-8')+b[e:]; done+=1
        out=b.decode('utf-8'); ast.parse(out); open(p,'w',encoding='utf-8').write(out)
    return done

def ru(n):
    it=_items(); return it[n-1][2][1]
