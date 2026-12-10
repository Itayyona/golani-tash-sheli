# -*- coding: utf-8 -*-
"""ביטויי חיפוש חופשי בשפות התרגום, מקושרים לצרכים הקיימים ב-data.json (needs).
כל ביטוי מתווסף כמילת מפתח לכל הבקשות שהצורך העברי המקביל מפנה אליהן (סדיר + קבע) –
כלומר אותה תוצאה שהחיפוש בעברית נותן לצורך הזה. אין כאן שינוי של לוגיקה, רק מילון."""
NEED_PHRASES = {
 # חובות
 'money': {
  'en': ['debts','debt','in debt','overdraft','financial difficulty'],
  'ru': ['долги','долг','в долгах','овердрафт','финансовые трудности'],
  'fr': ['dettes','dette','endetté','endettée','découvert','difficultés financières'],
 },
 # חוסר באוכל
 'food': {
  'en': ['not enough food','no food','lack of food','hungry','nothing to eat','empty fridge'],
  'ru': ['нехватка еды','не хватает еды','нет еды','голодный','голодная','нечего есть','пустой холодильник'],
  'fr': ['manque de nourriture','pas assez de nourriture','rien à manger','faim','frigo vide'],
 },
 # הכנסה נמוכה של ההורים
 'family-pay': {
  'en': ['parents with a low income','low income of parents','parents low income','low income','low-income parents','parents earn little'],
  'ru': ['низкий доход родителей','у родителей низкий доход','низкий доход','родители мало зарабатывают'],
  'fr': ['faibles revenus des parents','parents à faibles revenus','faibles revenus','revenus faibles des parents','parents gagnent peu'],
 },
 # אין איפה לישון
 'housing': {
  'en': ['nowhere to sleep','no place to sleep','nowhere to stay','no place to live','homeless'],
  'ru': ['негде ночевать','негде спать','нет места для ночлега','нет жилья','негде жить'],
  'fr': ['aucun endroit où dormir','aucun endroit ou dormir','nulle part où dormir','nulle part ou dormir','pas d’endroit où dormir','pas de logement'],
 },
 # בן משפחה חולה
 'sick': {
  'en': ['ill family member','sick family member','family member is sick','family member is ill'],
  'ru': ['болезнь члена семьи','больной член семьи','болен член семьи','заболел член семьи'],
  'fr': ['membre de la famille malade','famille malade','proche malade','un proche est malade'],
 },
}
