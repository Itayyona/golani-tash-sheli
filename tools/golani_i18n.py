import sys
css = r"""
/* ---------- שפות ---------- */
.lang-btn{display:inline-flex;align-items:center;gap:4px;min-height:40px;padding:0 10px;border-radius:999px;border:1px solid currentColor;background:transparent;color:inherit;font:inherit;font-size:.85rem;font-weight:700;cursor:pointer;order:2;margin-inline-start:auto}
.lang-btn:focus-visible{outline:3px solid #f3c969;outline-offset:2px}
header .top{flex-wrap:nowrap}
.lang-pop{position:absolute;z-index:1000;background:#fff;color:#2a221c;border-radius:14px;box-shadow:0 10px 30px rgba(40,30,20,.25);padding:6px;min-width:160px}
.lang-pop ul{list-style:none;margin:0;padding:0}
.lang-pop button{display:block;width:100%;text-align:start;padding:12px 14px;border:0;background:none;font:inherit;font-size:1rem;border-radius:10px;cursor:pointer;color:inherit}
.lang-pop button:hover,.lang-pop button:focus-visible{background:#f1ebe3;outline:none}
.lang-pop button[aria-current]{font-weight:800}
.i18n-note{display:flex;align-items:center;gap:10px;justify-content:space-between;margin:10px 12px 0;padding:10px 12px;border-radius:12px;background:#fff6dc;border:1px solid #e6cf8f;color:#4a3a12;font-size:.86rem;line-height:1.45}
.i18n-note button{flex:none;border:1px solid #b9993f;background:#fff;color:#4a3a12;border-radius:999px;padding:6px 12px;font:inherit;font-weight:700;cursor:pointer}
.he-only{margin:12px 4px 4px;font-size:.8rem;color:#6b5a49;font-style:italic}
html.i18n body{font-family:"Assistant",system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif}
html.i18n-ru body{font-family:system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif}
html.i18n [data-he]{text-align:right;font-family:"Assistant",system-ui,sans-serif}
"""
open(sys.argv[1],'w').write(css)
css2 = r"""
body.in-app .lang-btn{display:none}
.lang-pop.lang-sheet{position:fixed;top:50%;left:50%;transform:translate(-50%,-50%);min-width:240px;padding:10px;box-shadow:0 0 0 100vmax rgba(30,22,16,.45),0 14px 40px rgba(0,0,0,.3)}
.lang-pop.lang-sheet button{font-size:1.1rem;padding:14px 16px}
.g-mi-l{display:block;font-size:.8rem;opacity:.75;font-weight:600}
html.i18n [data-f="back"] svg,html.i18n .join svg,html.i18n .g-tile-go svg{transform:scaleX(-1)}
"""
open(sys.argv[1],'a').write(css2)
css3 = r"""
html.i18n body:not(.at-start) header .top{flex-wrap:nowrap !important;gap:.45rem !important}
html.i18n body.in-app .seg button{padding:0 .6rem !important;font-size:.82rem !important;white-space:nowrap}
html.i18n body.in-app header .top h1,html.i18n body.in-app header .top .brand{white-space:nowrap;min-width:0}
html.i18n .search svg{left:auto !important;right:1.1rem}
html.i18n.theme-v2:not(.hc) .search input{padding-inline:1.2rem 3rem}
"""
open(sys.argv[1],'a').write(css3)
css4 = r"""
html.i18n.theme-olive:not(.hc) #topics .topic::after{transform:rotate(135deg)}
"""
open(sys.argv[1],'a').write(css4)
T5 = {'en':('All request details','Close details'),'ru':('Все детали заявки','Скрыть детали'),'fr':('Tous les détails de la demande','Fermer les détails')}
css5 = ''.join(
  f'html.i18n-{l}.theme-olive:not(.hc) article:is(:not([data-he]),[data-short]) .card-h .t::after{{content:"{a}  ⌄"}}'
  f'html.i18n-{l}.theme-olive:not(.hc) article:is(:not([data-he]),[data-short]) .card-h[aria-expanded="true"] .t::after{{content:"{b}  ⌃"}}\n'
  for l,(a,b) in T5.items())
open(sys.argv[1],'a').write(css5)

# תרגום מקוצר: רכיבי ממשק מתורגמים בתוך כרטיס עברי
open(sys.argv[1],'a').write('article[data-short] [data-i18n-ok]{direction:ltr;text-align:left}\n')
