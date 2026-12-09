# -*- coding: utf-8 -*-
"""מילון המונחים המרכזי לגרסה הרוסית – מקור אחד לכל האפליקציה.

כל מונח צבאי מופיע ברוסית בתעתיק (ru), ובהופעה הראשונה בכל מסך גם עם הסבר ברוסית (ru_expl).
המילון משמש ל:
  1. לשונית "מונחים" בקובץ הבדיקה.
  2. מילות החיפוש ברוסית (he_search, ru_search, en, variants) – כל בקשה שמזכירה מונח מקבלת אותן.
  3. בדיקה אוטומטית: כל טקסט שבעברית מופיע בו המונח (he_re) חייב להכיל ברוסית את השם (ru_re).

status:
  'doc'      – לפי המילון המחייב שדנה שלחה (9.12.2026).
  'new'      – מונח שנמצא בתוכן ולא הופיע במילון; תעתיק מוצע – לאישור מקצועי.
  'verify'   – תעתיק או הגדרה שצריך לאמת מול הגורם המקצועי.
in_app: 'ru' – מופיע בתוכן שתורגם לרוסית; 'he' – מופיע רק בתוכן שעדיין בעברית.
"""

TERMS = [
 # id, he, ru, ru_expl, he_re, ru_re, he_search, ru_search, en, status, in_app, note
 dict(id='tash', he='ת"ש', ru='Таш', ru_expl='условия службы и социальная поддержка военнослужащих',
      he_re=r'(?<![א-ת])(?:ה)?ת"ש(?! בטאץ| שלי)', ru_re=r'Таш', he_search=['ת"ש','תש','ת״ש'], ru_search=['таш','социальная поддержка'], en='Tash', status='doc', in_app='ru'),
 dict(id='my_tash', he='הת"ש שלי', ru='Мой Таш', ru_expl='название приложения',
      he_re=r'הת"ש שלי', ru_re=r'Мой Таш', he_search=['הת"ש שלי','התש שלי'], ru_search=['мой таш'], en='My Tash', status='doc', in_app='ru'),
 dict(id='mashakit', he='מש"קית ת"ש', ru='Машакит Таш', ru_expl='специалист по социальным вопросам военнослужащих в подразделении',
      he_re=r'מש"קית', ru_re=r'Машакит', he_search=['מש"קית ת"ש','משקית תש','מש״קית ת״ש','משקית'], ru_search=['машакит таш','машакит','специалист по социальным вопросам'], en='Mashakit Tash', status='doc', in_app='ru',
      note='תפקיד ולא דרגה – לא "сержант".'),
 dict(id='ktzinat', he='קצינת ת"ש', ru='Кцинат Таш', ru_expl='офицер по социальным вопросам военнослужащих',
      he_re=r'קצינת', ru_re=r'Кцинат Таш', he_search=['קצינת ת"ש','קצינת תש','קצינת'], ru_search=['кцинат таш','кцинат','офицер по социальным вопросам'], en='Ktzinat Tash', status='doc', in_app='ru'),
 dict(id='staff', he='סגל הת"ש', ru='Сотрудники Таш', ru_expl='сотрудники службы социальной поддержки военнослужащих',
      he_re=r'סגל(?:י)? (?:ה)?ת"ש|גורם הת"ש', ru_re=r'(?i)сотрудник\w* Таш', he_search=['סגל הת"ש','סגל התש'], ru_search=['сотрудники таш'], en="the Tash staff", status='doc', in_app='ru'),
 dict(id='tash_betouch', he="ת\"ש בטאץ'", ru='Таш Бетач', ru_expl='онлайн-портал ЦАХАЛа по вопросам Таш',
      he_re=r'ת["״]ש בטאץ', ru_re=r'Таш Бетач', he_search=["ת\"ש בטאץ'",'תש בטאץ','ת״ש בטאץ׳'], ru_search=['таш бетач','портал таш'], en='Tash BeTouch', status='doc', in_app='ru'),
 dict(id='keva_betouch', he="קבע בטאץ'", ru='Кева Бетач', ru_expl='онлайн-портал для кадровых военнослужащих',
      he_re=r"קבע בטאץ", ru_re=r'Кева Бетач', he_search=["קבע בטאץ'",'קבע בטאץ'], ru_search=['кева бетач'], en='Keva BeTouch', status='doc', in_app='ru'),
 dict(id='merkaz_prat', he='מרכז פרט גולני', ru='Мерказ Прат Голани', ru_expl='центр поддержки военнослужащих бригады «Голани»',
      he_re=r'מרכז (?:ה)?פרט גולני|מרכז פרט|מרכז הפרט(?! ביבשה)', ru_re=r'Мерказ Прат', he_search=['מרכז פרט גולני','מרכז הפרט'], ru_search=['мерказ прат','центр поддержки военнослужащих'], en='Golani Personnel Center', status='doc', in_app='ru'),
 dict(id='hova', he='שירות חובה', ru='Хова', ru_expl='срочная военная служба',
      he_re=r'(?<![א-ת])(?:ב|ל|ה|מ|ו)?חובה(?![א-ת])', ru_re=r'Хов', he_search=['חובה','שירות חובה','סדיר'], ru_search=['хова','срочная служба','срочная'], en='Hova (mandatory service)', status='doc', in_app='ru',
      note='בכפתורים קצרים: "Хова · срочная".'),
 dict(id='keva', he='שירות קבע', ru='Кева', ru_expl='кадровая военная служба',
      he_re=r'(?<![א-ת])(?:ב|ל|ה|מ|ו|ש)?קבע(?! בטאץ)(?![א-ת])', ru_re=r'Кев', he_search=['קבע','שירות קבע'], ru_search=['кева','кадровая служба','кадровая'], en='Keva (career service)', status='doc', in_app='ru',
      note='בכפתורים קצרים: "Кева · кадровая".'),
 dict(id='hayal_boded', he='חייל/ת בודד/ה', ru='Хаяль Бодед', ru_expl='солдат-одиночка',
      he_re=r'בודד(?!/ה מובהק)(?!ים)|בודדה', ru_re=r'Хаяль Бодед|Бодед', he_search=['חייל בודד','חיילת בודדה','בודד','בודדה','בודדים'], ru_search=['хаяль бодед','солдат-одиночка','одиночка','одинокий солдат','бодед'], en='Hayal Boded (lone soldier)', status='doc', in_app='ru'),
 dict(id='boded_muvhak', he='בודד/ה מובהק/ת', ru='Бодед Мувхак', ru_expl='категория статуса Хаяль Бодед',
      he_re=r'מובהק', ru_re=r'Бодед Мувхак', he_search=['בודד מובהק','בודדה מובהקת','מובהק'], ru_search=['бодед мувхак','мувхак'], en='Boded Muvhak', status='doc', in_app='ru',
      note='לא "ההורים בחו"ל" ולא "в полном смысле" – התנאים המלאים לפי המקור.'),
 dict(id='hasar_oref', he='חסר/ת עורף משפחתי', ru='Хасар Ореф Мишпахти', ru_expl='военнослужащий без семейной поддержки',
      he_re=r'עורף משפחתי|חסר/ת עורף|חסרי עורף|נעדרי עורף', ru_re=r'Хасар Ореф Мишпахти', he_search=['חסר עורף משפחתי','חסרת עורף משפחתי','עורף משפחתי'], ru_search=['хасар ореф мишпахти','хасар ореф','без семейной поддержки'], en='Hasar Oref Mishpachti', status='doc', in_app='ru'),
 dict(id='zakai_siyua', he='זכאי/ת סיוע', ru='Закай Сиюа', ru_expl='военнослужащий, имеющий право на помощь',
      he_re=r'זכאי(?:/ת)? סיוע|זכאית סיוע', ru_re=r'Закай Сиюа', he_search=['זכאי סיוע','זכאית סיוע'], ru_search=['закай сиюа','заккай сиюа','закай'], en='Zakai Siyua', status='doc', in_app='ru'),
 dict(id='tashmash', he='תשמ"ש', ru='Ташмаш', ru_expl='семейные выплаты',
      he_re=r'תשמ"ש', ru_re=r'Ташмаш', he_search=['תשמ"ש','תשמש','תשמ״ש','תשלומי משפחה'], ru_search=['ташмаш','семейные выплаты'], en='Tashmash', status='doc', in_app='ru'),
 dict(id='hatash', he='הת"ש', ru='Хаташ', ru_expl='послабления в условиях прохождения службы',
      he_re=r'הקלות בתנאי שירות|הת"ש \d', ru_re=r'Хаташ', he_search=['הת"ש','התש','הקלות בתנאי שירות'], ru_search=['хаташ','послабления'], en='Hatash', status='doc', in_app='ru'),
 dict(id='hatash_3', he='הת"ש 3', ru='Хаташ 3', ru_expl='', he_re=r'הת"ש 3', ru_re=r'Хаташ 3', he_search=['הת"ש 3','התש 3'], ru_search=['хаташ 3'], en='Hatash 3', status='verify', in_app='he',
      note='המקור בעברית לא מגדיר את הרמה – הסבר לאישור מקצועי.'),
 dict(id='hatash_5', he='הת"ש 5', ru='Хаташ 5', ru_expl='', he_re=r'הת"ש 5', ru_re=r'Хаташ 5', he_search=['הת"ש 5','התש 5'], ru_search=['хаташ 5'], en='Hatash 5', status='verify', in_app='he',
      note='המקור בעברית לא מגדיר את הרמה – הסבר לאישור מקצועי.'),
 dict(id='hatash_7', he='הת"ש 7', ru='Хаташ 7', ru_expl='', he_re=r'הת"ש 7', ru_re=r'Хаташ 7', he_search=['הת"ש 7','התש 7'], ru_search=['хаташ 7'], en='Hatash 7', status='verify', in_app='he',
      note='המקור בעברית לא מגדיר את הרמה – הסבר לאישור מקצועי.'),
 dict(id='halana', he='הלנה', ru='Халана', ru_expl='предоставление места для проживания',
      he_re=r'הלנ(?:ה|ות)', ru_re=r'Халан', he_search=['הלנה','הלנות'], ru_search=['халана','халанот','проживание'], en='Halana', status='doc', in_app='ru'),
 dict(id='beit_hahayal', he='בית החייל', ru='Бейт ха-Хаяль', ru_expl='Дом солдата',
      he_re=r'בית החייל', ru_re=r'Бейт ха-Хаяль', he_search=['בית החייל','בית חייל'], ru_search=['бейт ха-хаяль','бейт а-хаяль','дом солдата'], en='Beit HaHayal', status='doc', in_app='ru'),
 dict(id='aguda', he='האגודה למען החייל', ru='Агуда ле-Маан ха-Хаяль', ru_expl='Ассоциация поддержки военнослужащих',
      he_re=r'האגודה למען החייל', ru_re=r'Агуда ле-Маан ха-Хаяль', he_search=['האגודה למען החייל','אגודה למען החייל','האגודה'], ru_search=['агуда ле-маан ха-хаяль','агуда','ассоциация поддержки военнослужащих','awis'], en='the Association for the Wellbeing of Israel\'s Soldiers (AWIS)', status='doc', in_app='ru'),
 dict(id='hufsha', he='חופשה מיוחדת', ru='Хуфша Меюхедет', ru_expl='специальный отпуск',
      he_re=r'חופש(?:ה|ות) מיוחד(?:ת|ות)', ru_re=r'Хуфша Меюхедет', he_search=['חופשה מיוחדת','חופשות מיוחדות'], ru_search=['хуфша меюхедет','специальный отпуск','отпуск'], en='special leave', status='doc', in_app='ru'),
 dict(id='bazak', he='מענק בזק', ru='Маанак Базак', ru_expl='срочная единовременная выплата',
      he_re=r'מענק בזק', ru_re=r'Маанак Базак', he_search=['מענק בזק','בזק'], ru_search=['маанак базак','базак'], en='Maanak Bazak', status='doc', in_app='he'),
 dict(id='tavei_kniya', he='תווי קנייה', ru='Тавей Кния', ru_expl='ваучеры на покупки',
      he_re=r'תווי קנייה', ru_re=r'Тавей Кния', he_search=['תווי קנייה','תווי קניה','תווים'], ru_search=['тавей кния','ваучеры на покупки','ваучеры'], en='shopping vouchers (Tavei Kniya)', status='doc', in_app='ru',
      note='לא "продуктовые" – אין במקור הגבלה למזון.'),
 dict(id='dmei_kalkala', he='דמי כלכלה', ru='Дмей Калькала', ru_expl='денежная компенсация на питание',
      he_re=r'דמי כלכלה', ru_re=r'Дмей Калькала', he_search=['דמי כלכלה'], ru_search=['дмей калькала','компенсация на питание'], en='Dmei Kalkala', status='doc', in_app='ru'),
 dict(id='heter_avoda', he='היתר עבודה פרטית', ru='Этер Авода Пратит', ru_expl='разрешение на работу вне армии',
      he_re=r'היתר עבודה', ru_re=r'Этер Авода', he_search=['היתר עבודה פרטית','היתר עבודה'], ru_search=['этер авода пратит','разрешение на работу'], en='Heter Avoda Pratit (private work permit)', status='doc', in_app='ru'),
 dict(id='hoger', he='חוגר', ru='Хогер', ru_expl='военное удостоверение',
      he_re=r'(?<![א-ת])ל?חוגר', ru_re=r'Хогер', he_search=['חוגר'], ru_search=['хогер','военное удостоверение'], en='Hoger (military ID)', status='doc', in_app='he'),
 dict(id='ramap', he='רמ"פ (רמת פעילות)', ru='Рамап', ru_expl='Рамат Пеилут – категория служебной активности',
      he_re=r'רמ"פ|רמת פעילות|רמת הפעילות', ru_re=r'Рамап|Рамат Пеилут', he_search=['רמ"פ','רמפ','רמת פעילות'], ru_search=['рамап','рамат пеилут','категория служебной активности'], en='Ramap (activity level)', status='doc', in_app='ru',
      note='שומרים על הסיווגים כמו בעברית, כולל הפלוס (א+).'),
 dict(id='mofet', he='מופת', ru='Мофет', ru_expl='подразделение ЦАХАЛа по вопросам денежного довольствия, условий службы и прав военнослужащих',
      he_re=r'(?<![א-ת])(?:ב|ל|ה)?מופת', ru_re=r'Мофет', he_search=['מופת'], ru_search=['мофет'], en='Mofet', status='doc', in_app='ru'),
 dict(id='mashan', he='משא"ן', ru='Машан', ru_expl='служба управления персоналом',
      he_re=r'משא"ן', ru_re=r'Машан', he_search=['משא"ן','משאן'], ru_search=['машан'], en='Mashan', status='doc', in_app='ru'),
 dict(id='ramad_prat', he='רמ"ד פרט', ru='Рамад Прат', ru_expl='руководитель сектора по вопросам поддержки военнослужащих',
      he_re=r'רמ"ד פרט', ru_re=r'Рамад Прат', he_search=['רמ"ד פרט','רמד פרט'], ru_search=['рамад прат'], en='Ramad Prat', status='doc', in_app='ru'),
 dict(id='malshab', he='מלש"ב', ru='Мальшаб', ru_expl='кандидат на военную службу',
      he_re=r'מלש"ב', ru_re=r'Мальшаб', he_search=['מלש"ב','מלשב'], ru_search=['мальшаб','до призыва'], en='Malshab (pre-enlistee)', status='doc', in_app='ru'),
 dict(id='template_horim', he='טמפלט הורים', ru='Темплейт Хорим', ru_expl='документ, оформляемый сотрудниками Таш',
      he_re=r'טמפלט הורים', ru_re=r'Темплейт Хорим', he_search=['טמפלט הורים','טמפלט'], ru_search=['темплейт хорим','темплейт'], en='Parents\' template', status='doc', in_app='ru'),
 dict(id='template_gvulot', he='טמפלט גבולות', ru='Темплейт Гвулот', ru_expl='документ со сведениями о пересечении границ',
      he_re=r'טמפלט גבולות', ru_re=r'Темплейт Гвулот', he_search=['טמפלט גבולות'], ru_search=['темплейт гвулот'], en='border-crossing template', status='doc', in_app='he'),
 dict(id='dirat_alach', he='דירת אל"ח', ru='Дират Алах', ru_expl='жильё, предоставляемое в рамках программы ЦАХАЛа',
      he_re=r'אל"ח', ru_re=r'Дират Алах|Дирот Алах', he_search=['דירת אל"ח','דירת אלח','אל"ח'], ru_search=['дират алах','алах'], en='Alach apartment', status='doc', in_app='ru'),
 dict(id='aatz', he='אע"צ', ru='ААЦ', ru_expl='гражданский сотрудник ЦАХАЛа',
      he_re=r'אע"צ', ru_re=r'ААЦ', he_search=['אע"צ','אעצ'], ru_search=['аац','гражданский сотрудник'], en='IDF civilian employee', status='doc', in_app='ru'),
 dict(id='doch1', he='דו"ח 1', ru='Дох 1', ru_expl='ежедневный отчёт о присутствии',
      he_re=r'דו"ח 1', ru_re=r'Дох 1', he_search=['דו"ח 1','דוח 1'], ru_search=['дох 1'], en='Doch 1', status='doc', in_app='ru'),
 dict(id='poked', he='פוקד', ru='Покед', ru_expl='уполномоченное должностное лицо',
      he_re=r'פוקד', ru_re=r'Покед', he_search=['פוקד'], ru_search=['покед'], en='Poked', status='verify', in_app='ru',
      note='לאמת מול הפקודה מי הוא "פוקד" בהקשר של הצהרה על מסמך בשפה זרה. לא להרחיב את סמכויותיו.'),
 dict(id='kamashap', he='קמש"פ', ru='Камашап', ru_expl='', he_re=r'קמש"פ', ru_re=r'Камашап', he_search=['קמש"פ','קמשפ'], ru_search=['камашап'], en='Kamashap', status='verify', in_app='ru',
      note='לאמת את התעתיק ואת הגדרת התפקיד מול הגורם המקצועי – בינתיים בלי הסבר.'),
 dict(id='nagad', he='נגד/ת', ru='Нагад', ru_expl='военнослужащий неофицерского состава кадровой службы',
      he_re=r'(?<![א-ת])נגד(?:/ת)?(?![א-ת])', ru_re=r'Нагад', he_search=['נגד','נגדת','נגדים'], ru_search=['нагад'], en='NCO (Nagad)', status='doc', in_app='ru',
      note='לא "сверхсрочник".'),
 dict(id='katzin', he='קצין/ה', ru='Кацин', ru_expl='офицер', he_re=r'קצין', ru_re=r'(?i)офицер|Кацин', he_search=['קצין','קצינה'], ru_search=['кацин','офицер'], en='officer', status='doc', in_app='ru',
      note='בתוכן נשאר "офицер" (כמו בנוסחים שהוצעו לפריטים 131 ו-239).'),
 dict(id='sgan_aluf', he='סא"ל', ru='Саган Алуф', ru_expl='подполковник',
      he_re=r'סא"ל', ru_re=r'Саган Алуф', he_search=['סא"ל','סאל','סגן אלוף'], ru_search=['саган алуф','подполковник'], en='Lieutenant colonel (Sgan Aluf)', status='doc', in_app='ru'),
 dict(id='keren_hakeva', he='קרן הקבע', ru='Керен ха-Кева', ru_expl='фонд кадровой службы',
      he_re=r'קרן הקבע', ru_re=r'Керен ха-Кева', he_search=['קרן הקבע','קרן קבע'], ru_search=['керен ха-кева','фонд кадровой службы'], en='Keva Fund', status='doc', in_app='ru'),
 dict(id='aka', he='אכ"א', ru='АКА', ru_expl='Управление личного состава ЦАХАЛа',
      he_re=r'אכ"א', ru_re=r'АКА', he_search=['אכ"א','אכא'], ru_search=['ака'], en='Personnel Directorate (AKA)', status='doc', in_app='he'),
 dict(id='tzahal', he='צה"ל', ru='ЦАХАЛ', ru_expl='Армия обороны Израиля',
      he_re=r'צה"ל', ru_re=r'ЦАХАЛ', he_search=['צה"ל','צהל'], ru_search=['цахал','армия обороны израиля'], en='IDF', status='doc', in_app='ru'),
 # --- מונחים שנמצאו בתוכן ולא הופיעו במילון: תעתיק מוצע, לאישור מקצועי ---
 dict(id='yom_sidurim', he='יום סידורים', ru='Йом Сидурим', ru_expl='день для личных дел',
      he_re=r'(?:יום|ימי) סידורים', ru_re=r'Йом Сидурим', he_search=['יום סידורים','ימי סידורים'], ru_search=['йом сидурим','день для личных дел'], en='Yom Sidurim (errand day)', status='new', in_app='ru'),
 dict(id='tavei_hag', he='תווי חג', ru='Тавей Хаг', ru_expl='праздничные ваучеры на покупки',
      he_re=r'תווי חג', ru_re=r'Тавей Хаг', he_search=['תווי חג'], ru_search=['тавей хаг','праздничные ваучеры'], en='holiday vouchers (Tavei Hag)', status='new', in_app='ru'),
 dict(id='tomechal', he='תומכ"ל', ru='Томхаль', ru_expl='боевая поддержка', he_re=r'תומכ"ל', ru_re=r'Томхаль', he_search=['תומכ"ל','תומכל'], ru_search=['томхаль','боевая поддержка'], en='combat support (Tomchal)', status='new', in_app='ru'),
 dict(id='moked_bodedim', he='מוקד הבודדים', ru='Мокед ха-Бодедим', ru_expl='горячая линия для военнослужащих в статусе Хаяль Бодед',
      he_re=r'מוקד הבודדים|מוקד מרכז הבודדים', ru_re=r'Мокед ха-Бодедим', he_search=['מוקד הבודדים','מוקד בודדים'], ru_search=['мокед ха-бодедим','горячая линия'], en='lone soldier hotline', status='new', in_app='ru'),
 dict(id='merkaz_bodedim', he='מרכז הבודדים', ru='Мерказ ха-Бодедим', ru_expl='центр по делам военнослужащих в статусе Хаяль Бодед',
      he_re=r'מרכז הבודדים', ru_re=r'Мерказ ха-Бодедим', he_search=['מרכז הבודדים','מרכז בודדים'], ru_search=['мерказ ха-бодедим'], en='Lone Soldier Center', status='new', in_app='ru'),
]

# מונחים מהמילון שנשלח שלא נמצאו באפליקציה – לא נוספו (לפי ההנחיה "אין להוסיף תוכן חדש"):
NOT_IN_APP = ['מענק פיקוד','דמי קיום','שלישות','הת"ש 2','חבר (מועדון הטבות)']

BY_ID = {t['id']: t for t in TERMS}

def first(tid):
    """הופעה ראשונה במסך: שם + הסבר בסוגריים."""
    t = BY_ID[tid]
    return f"{t['ru']} ({t['ru_expl']})" if t['ru_expl'] else t['ru']
