# -*- coding: utf-8 -*-
"""תרגום מקוצר לבקשות החובה שלא תורגמו במלואן: כותרת + תקציר (EN, RU, FR).
שאר הכרטיס נשאר בעברית, ומעליו הודעה בשפה שהפרטים המלאים בעברית."""

NOTE = {
 'en': 'Only the title and summary are translated. The full details below are in Hebrew. Your Mashakit Tash (unit welfare NCO) can help you with the request.',
 'ru': 'Переведены только название и краткое описание. Полная информация ниже – на иврите. С заявкой вам поможет Машакит Таш (специалист по социальным вопросам военнослужащих в подразделении).',
 'fr': "Seuls le titre et le résumé sont traduits. Les informations complètes ci-dessous sont en hébreu. Votre Mashakit Tash (sous-officière chargée de l'aide sociale dans l'unité) peut vous aider pour la demande.",
}

# rid: {'title': (en, ru, fr), 'summary': (en, ru, fr)}
S = {}

S['s-econ-teeth'] = {
 'title': ('Prosthetic dental treatment (crowns and implants)',
           'Протезирование зубов (коронки и импланты)',
           'Soins dentaires prothétiques (couronnes et implants)'),
 'summary': ('A referral for dental treatment (crowns/implants) at the IDF dental service, for a soldier who cannot afford the treatment. This is not a cash refund.',
             'Направление на лечение зубов (коронки/импланты) в военной стоматологической службе для военнослужащего, который не может оплатить лечение. Это не денежное возмещение.',
             "Une orientation vers des soins dentaires (couronnes/implants) au service dentaire militaire, pour un(e) soldat(e) qui n'a pas les moyens de financer les soins. Ce n'est pas un remboursement."),
}
S['s-driving'] = {
 'title': ('Driving course voucher – by committee',
           'Ваучер на курсы вождения – по решению комиссии',
           'Bon pour des cours de conduite – sur décision de commission'),
 'summary': ('A civilian driving course before discharge, for outstanding soldiers from certain groups.',
             'Гражданские курсы вождения перед демобилизацией – для отличившихся военнослужащих из определённых категорий.',
             'Des cours de conduite civils avant la libération, pour des soldat(e)s exemplaires de certaines catégories.'),
}
S['s-lost-items'] = {
 'title': ('Compensation for loss of or damage to personal items',
           'Компенсация за утрату или повреждение личных вещей',
           'Indemnisation pour perte ou dommage d’effets personnels'),
 'summary': ('Compensation for personal civilian items that were lost or damaged because of your service, when the item was in personal use and you were not negligent in looking after it.',
             'Компенсация за личные гражданские вещи, утраченные или повреждённые в связи со службой, если вещь была в личном пользовании и военнослужащий не проявил небрежности при её хранении.',
             "Indemnisation pour des effets personnels civils perdus ou endommagés en raison du service, lorsque l'objet était à usage personnel et que le/la soldat(e) n'a pas fait preuve de négligence."),
}
S['s-transport'] = {
 'title': ('Travel refund – town without public transport',
           'Возмещение расходов на проезд – населённый пункт без общественного транспорта',
           'Remboursement des frais de transport – localité sans transports en commun'),
 'summary': ('A refund of travel costs for a soldier who lives in a town without adequate public transport and has to get to the nearest junction on their own.',
             'Возмещение расходов на проезд для военнослужащего, который живёт в населённом пункте без достаточного общественного транспорта и вынужден самостоятельно добираться до ближайшего перекрёстка.',
             "Remboursement des frais de transport pour un(e) soldat(e) qui habite une localité sans transports en commun suffisants et doit se rendre par ses propres moyens au carrefour le plus proche."),
}
S['s-shorten'] = {
 'title': ('Shortened service for personal reasons',
           'Сокращение срока службы по личным причинам',
           'Raccourcissement du service pour raisons personnelles'),
 'summary': ("A request to shorten your service because of a financial, medical or social problem in the family that doesn't allow you to complete full service.",
             'Заявка на сокращение срока службы из-за финансовой, медицинской или социальной проблемы в семье, которая не позволяет пройти службу полностью.',
             "Une demande de raccourcir le service en raison d'un problème financier, médical ou social de la famille qui ne permet pas d'effectuer un service complet."),
}
S['s-work-combat'] = {
 'title': ('Work permit',
           'Этер Авода (разрешение на работу)',
           'Autorisation de travail'),
 'summary': ('A permit to work and earn a salary outside your unit’s activity hours, for soldiers at Ramap (activity level) A+. It only requires approval from your unit commander – no financial documents.',
             'Разрешение работать и получать зарплату вне часов службы в подразделении – для военнослужащих с Рамап (Рамат Пеилут – категория служебной активности) А+. Нужно только согласие командира подразделения, без финансовых документов.',
             "Une autorisation de travailler et d'être rémunéré(e) en dehors des heures d'activité de l'unité, pour les soldat(e)s au Ramap (niveau d'activité) A+. Seule l'approbation du commandant d'unité est requise – sans justificatifs financiers."),
}
S['s-work-econ'] = {
 'title': ('Work permit – financial hardship',
           'Этер Авода (разрешение на работу) – финансовые трудности',
           'Autorisation de travail – difficultés financières'),
 'summary': ('A permit meant to help a soldier and their family who are in severe financial or social hardship. With this permit you can work and earn a salary outside your unit’s activity hours.',
             'Разрешение, которое помогает военнослужащему и его семье в тяжёлом финансовом или социальном положении. С этим разрешением можно работать и получать зарплату вне часов службы в подразделении.',
             "Une autorisation destinée à aider le/la soldat(e) et sa famille en grande difficulté financière ou sociale. Elle permet de travailler et d'être rémunéré(e) en dehors des heures d'activité de l'unité."),
}
S['s-work-business'] = {
 'title': ('Exceptional work permit – private business',
           'Исключительное разрешение на работу – собственный бизнес',
           'Autorisation de travail exceptionnelle – entreprise privée'),
 'summary': ('A permit for cases where you have income from a private business or own a private business, including a business you inherited.',
             'Разрешение для случаев, когда у военнослужащего есть доход от собственного бизнеса или он владеет бизнесом, в том числе полученным по наследству.',
             "Une autorisation pour les cas où vous avez des revenus d'une entreprise privée ou en possédez une, y compris une entreprise reçue en héritage."),
}
S['s-leave-econ'] = {
 'title': ('Special leave – financial',
           'Хуфша Меюхедет (специальный отпуск) по финансовым причинам',
           'Congé spécial – raisons financières'),
 'summary': ('Leave meant to help a soldier in financial hardship who wants to go out to work.',
             'Отпуск для военнослужащего в трудном финансовом положении, который хочет выйти на работу.',
             'Un congé destiné à aider un(e) soldat(e) en difficulté financière qui souhaite travailler.'),
}
S['s-leave-personal'] = {
 'title': ('Special leave – personal',
           'Хуфша Меюхедет (специальный отпуск) по личным причинам',
           'Congé spécial – raisons personnelles'),
 'summary': ('Leave for a soldier with a personal, social or exceptional problem that isn’t covered by the other leave types.',
             'Отпуск для военнослужащего с личной, социальной или исключительной проблемой, которая не решается другими видами отпусков.',
             "Un congé pour un(e) soldat(e) ayant un problème personnel, social ou exceptionnel qui n'est couvert par aucun autre type de congé."),
}
S['s-leave-study'] = {
 'title': ('Special leave for studies and exams',
           'Хуфша Меюхедет (специальный отпуск) для учёбы и экзаменов',
           'Congé spécial pour études et examens'),
 'summary': ('Leave to help you prepare for matriculation (Bagrut) exams, the psychometric exam, the Amir/Amiram English exams and entrance exams to higher education institutions.',
             'Отпуск для подготовки к экзаменам на аттестат зрелости (багрут), психометрическому экзамену, экзаменам по английскому «Амир»/«Амирам» и вступительным экзаменам в высшие учебные заведения.',
             "Un congé pour préparer les examens du baccalauréat israélien (Bagrout), l'examen psychométrique, les examens d'anglais Amir/Amiram et les examens d'entrée dans l'enseignement supérieur."),
}
S['s-leave-abroad'] = {
 'title': ('Special leave to visit a first-degree relative abroad',
           'Хуфша Меюхедет (специальный отпуск) для поездки к родственнику первой степени за границу',
           "Congé spécial pour rendre visite à un proche au premier degré à l'étranger"),
 'summary': ('Leave for a soldier (who is not a lone soldier) whose parent, child or spouse lives abroad. The request also needs a border-crossing record (Template Gvulot) from the Population Authority, showing that the relative has lived abroad for more than half a year – the Tash staff produce it after the request is opened and the conditions are met.',
             'Отпуск для военнослужащего (не в статусе «Хаяль Бодед»), у которого один из родителей, ребёнок или супруг/супруга живёт за границей. Для заявки также нужен Темплейт Гвулот (выписка о пересечении границы из Министерства внутренних дел), подтверждающий, что родственник живёт за границей более полугода. Его оформляют сотрудники Таш после открытия заявки и при соблюдении условий.',
             "Un congé pour un(e) soldat(e) (qui n'est pas soldat(e) isolé(e)) dont un parent, un enfant ou le/la conjoint(e) vit à l'étranger. La demande nécessite aussi un relevé des passages de frontière (Template Gvoulot) du ministère de l'Intérieur, montrant que le proche vit à l'étranger depuis plus de six mois – l'équipe Tash l'établit après l'ouverture de la demande, si les conditions sont remplies."),
}
S['s-hatash'] = {
 'title': ('Relief in service conditions (Hatash) – sleeping at home',
           'Хаташ – ночёвка дома',
           'Allègement des conditions de service (Hatash) – dormir à la maison'),
 'summary': ('Relief that lets you sleep at home some nights a week (2, 3, 5 or 7 nights), so you can help a first-degree family member who needs you because of a difficult medical, mental, social or financial situation.',
             'Хаташ (послабления в условиях прохождения службы) позволяет ночевать дома несколько ночей в неделю (2, 3, 5 или 7), чтобы помогать родственнику первой степени, которому вы нужны из-за тяжёлого медицинского, психологического, социального или финансового положения.',
             "Un allègement qui permet de dormir à la maison certaines nuits de la semaine (2, 3, 5 ou 7 nuits), pour aider un membre de la famille au premier degré qui a besoin de vous en raison d'une situation médicale, psychologique, sociale ou financière difficile."),
}
S['s-hatash-builtin'] = {
 'title': ('Built-in (automatic) Hatash – eligible groups',
           'Встроенный (автоматический) Хаташ – категории, имеющие право',
           'Hatash intégré (automatique) – catégories éligibles'),
 'summary': ('Groups that are entitled to relief in service conditions automatically, without the commander’s discretion. The Ktzinat Tash (unit welfare officer) approves and enters it.',
             'Категории военнослужащих, которые имеют право на Хаташ (послабления в условиях прохождения службы) автоматически, без решения командира. Кцинат Таш (офицер по социальным вопросам военнослужащих) в подразделении утверждает и вносит его в систему.',
             "Les catégories qui ont droit à un allègement des conditions de service de manière intégrée, sans appréciation du commandant. La Ktzinat Tash (officière chargée de l'aide sociale) de l'unité l'approuve et l'enregistre."),
}
S['s-halana-temp'] = {
 'title': ('Immediate temporary housing (Beit HaHayal)',
           'Срочная временная Халана (Бейт ха-Хаяль)',
           "Hébergement temporaire immédiat (Beit HaHayal)"),
 'summary': ('Immediate accommodation at Beit HaHayal (soldiers’ hostel) for a soldier who has no permanent place to sleep because of social or personal problems.',
             'Срочное размещение в Бейт ха-Хаяль (Доме солдата) для военнослужащего, у которого нет постоянного места для ночлега из-за социальных или личных проблем.',
             "Un hébergement immédiat au Beit HaHayal (foyer du soldat) pour un(e) soldat(e) qui n'a pas de lieu fixe pour dormir en raison de problèmes sociaux ou personnels."),
}
S['s-halana-prat'] = {
 'title': ('Housing for personal reasons',
           'Халана по личным причинам',
           'Hébergement pour raisons personnelles'),
 'summary': ('Permanent accommodation at Beit HaHayal or in an AWIS apartment, for a soldier who has to live away from home permanently for exceptional personal or social reasons.',
             'Халана (размещение) – постоянное проживание в Бейт ха-Хаяль (Доме солдата) или в квартире Агуда ле-Маан ха-Хаяль (Ассоциации поддержки военнослужащих) для военнослужащего, который вынужден постоянно жить вне дома по исключительным личным или социальным причинам.',
             "Un hébergement permanent au Beit HaHayal ou dans un appartement de l'AWIS, pour un(e) soldat(e) qui doit vivre durablement hors de chez lui/elle pour des raisons personnelles ou sociales exceptionnelles."),
}
S['s-halana-distance'] = {
 'title': ('Housing due to distance',
           'Халана из-за удалённости',
           'Hébergement pour raison de distance'),
 'summary': ('An accommodation solution for a soldier assigned to a unit far from home that has no permanent sleeping arrangements: Beit HaHayal, the ANA lodging facility in Petah Tikva, or a conversion to room rent up to 35 km from the unit.',
             'Халана (размещение) для военнослужащего, направленного в подразделение далеко от дома, где нет постоянных условий для ночлега: Бейт ха-Хаяль (Дом солдата), место проживания «АНА» в Петах-Тикве или компенсация аренды комнаты не дальше 35 км от подразделения.',
             "Une solution d'hébergement pour un(e) soldat(e) affecté(e) à une unité éloignée de chez lui/elle et sans hébergement permanent : Beit HaHayal, le lieu d'hébergement ANA à Petah Tikva, ou une conversion en location de chambre à 35 km au maximum de l'unité."),
}
S['s-housing-alach'] = {
 'title': ('Alach apartment',
           'Дират Алах',
           'Appartement Alach'),
 'summary': ('A furnished and equipped apartment, including a regular supply of food and cleaning products. For lone soldiers, Zakai Siyua soldiers, soldiers entitled to housing for personal reasons, and evacuees. There are also combat soldiers’ apartments (single room) and apartments for Haredi soldiers.',
             'Дират Алах (жильё, предоставляемое в рамках программы ЦАХАЛа) – меблированная и оборудованная квартира с регулярным снабжением продуктами и моющими средствами. Для Хаяль Бодед (одиноких военнослужащих), Закай Сиюа (военнослужащих, имеющих право на помощь), имеющих право на Халана по личным причинам и эвакуированных. Есть также квартиры для бойцов (комната на одного) и квартиры для ультраортодоксальных военнослужащих.',
             "Un appartement meublé et équipé, avec un approvisionnement régulier en nourriture et en produits d'entretien. Destiné aux soldat(e)s isolé(e)s, aux Zakai Siyua, aux ayants droit à l'hébergement pour raisons personnelles et aux évacué(e)s. Il existe aussi des appartements pour combattants (chambre individuelle) et pour soldats haredim."),
}
S['s-housing-kibbutz'] = {
 'title': ('Imutz BaKibbutz (housing arrangement for lone soldiers in a kibbutz)',
           'Имуц ба-кибуц (программа проживания для одиноких военнослужащих в кибуце)',
           'Imutz BaKibbutz (solution de logement pour les soldats isolés dans un kibboutz)'),
 'summary': ('A single room on a kibbutz, including food, laundry and support from an adoptive family (if you want).',
             'Комната на одного в кибуце – с питанием, стиркой и поддержкой принимающей семьи (по желанию).',
             'Une chambre individuelle dans un kibboutz, avec repas, lessive et accompagnement par une famille d’accueil (si vous le souhaitez).'),
}
S['s-housing-beit'] = {
 'title': ('Accommodation at Beit HaHayal',
           'Проживание в Бейт ха-Хаяль',
           'Hébergement au Beit HaHayal'),
 'summary': ('Accommodation at one of the Beit HaHayal hostels around the country, including breakfast and dinner, laundry, leisure activities, and personal and social support.',
             'Проживание в одном из Бейт ха-Хаяль (Домов солдата) по всей стране – с завтраком и ужином, стиркой, досугом, личным и социальным сопровождением.',
             "Un hébergement dans l'un des Beit HaHayal du pays, avec petit-déjeuner et dîner, lessive, activités de loisirs et accompagnement personnel et social."),
}
S['s-rent'] = {
 'title': ('Rent assistance',
           'Компенсация расходов на аренду',
           'Participation au loyer'),
 'summary': ('A monthly refund of rent, up to a ceiling that is updated from time to time.',
             'Ежемесячное возмещение арендной платы – до предельного размера, который периодически обновляется.',
             "Un remboursement mensuel du loyer, jusqu'à un plafond mis à jour périodiquement."),
}
S['s-rent-special'] = {
 'title': ('Exceptional rent – Zakai Siyua or housing for personal reasons',
           'Исключительная компенсация аренды – Закай Сиюа или Халана по личным причинам',
           'Loyer exceptionnel – Zakai Siyua ou hébergement pour raisons personnelles'),
 'summary': ('Rent assistance for a Zakai Siyua soldier (soldier entitled to assistance) or a soldier entitled to housing for personal reasons who, for social, mental or exceptional reasons, cannot live in a military housing solution.',
             'Компенсация расходов на аренду для Закай Сиюа (военнослужащего, имеющего право на помощь) или имеющего право на Халана (размещение) по личным причинам, который по социальным, психологическим или исключительным причинам не может жить в военном жилье.',
             "Participation au loyer pour un(e) Zakai Siyua (soldat ayant droit à l'aide) ou un(e) ayant droit à l'hébergement pour raisons personnelles qui, pour des raisons sociales, psychologiques ou exceptionnelles, ne peut pas vivre dans un logement militaire."),
}
S['s-married'] = {
 'title': ('Benefits for married soldiers or common-law partners',
           'Льготы для военнослужащих, состоящих в браке или в гражданском партнёрстве',
           'Avantages pour les soldat(e)s marié(e)s ou en union libre reconnue'),
 'summary': ('An overview of the benefits for married soldiers and recognized common-law partners (registered with the Ministry of Interior).',
             'Сводка льгот для военнослужащих, состоящих в браке или в гражданском партнёрстве (зарегистрированном в Министерстве внутренних дел).',
             "Un récapitulatif des avantages pour les soldat(e)s marié(e)s et en union libre reconnue (enregistrée au ministère de l'Intérieur)."),
}
S['s-kindergarten'] = {
 'title': ('Kindergarten refund – soldier parent',
           'Возмещение расходов на детский сад – военнослужащий-родитель',
           "Remboursement des frais de maternelle et de garde – soldat(e) parent"),
 'summary': ('A monthly refund of up to ₪580 per child, for pre-compulsory kindergarten, daycare, after-school care or a nanny.',
             'Ежемесячное возмещение до 580 ₪ на каждого ребёнка – за детский сад (до обязательного), ясли, продлёнку или няню.',
             "Un remboursement mensuel jusqu'à 580 ₪ par enfant, pour la maternelle (avant la maternelle obligatoire), la crèche, la garderie périscolaire ou une nounou."),
}
S['s-pregnancy'] = {
 'title': ('Pregnant soldier – relief and service conditions',
           'Военнослужащая во время беременности – облегчения и условия службы',
           'Soldate enceinte – allègements et conditions de service'),
 'summary': ('Activity restrictions and relief for a pregnant soldier, to protect her health and the baby’s, without harming her rights.',
             'Ограничения нагрузки и облегчения для беременной военнослужащей – чтобы сохранить её здоровье и здоровье ребёнка, без ущерба для её прав.',
             "Des restrictions d'activité et des allègements pour une soldate enceinte, pour protéger sa santé et celle du bébé, sans porter atteinte à ses droits."),
}
S['s-birth'] = {
 'title': ('Birth and parenthood period (maternity leave)',
           'Период родов и родительства (декретный отпуск)',
           'Période de naissance et de parentalité (congé maternité)'),
 'summary': ('Leave after birth, adoption, surrogacy or foster care. The period counts as service for all purposes, and a maternity-pay substitute is paid during it.',
             'Отпуск после родов, усыновления, суррогатного материнства или приёмной опеки. Этот период полностью засчитывается в срок службы, и в течение него выплачивается замена пособия по родам.',
             "Un congé après une naissance, une adoption, une gestation pour autrui ou un placement familial. Cette période compte comme du service à tous égards, et une indemnité remplaçant l'allocation de maternité est versée."),
}
S['s-partner-birth'] = {
 'title': ('Soldier whose partner gave birth',
           'Военнослужащий, у которого родила партнёрша',
           'Soldat dont la conjointe a accouché'),
 'summary': ('A soldier whose partner gave birth is entitled to part of the birth and parenthood period, in addition to regular leave.',
             'Военнослужащий, у которого родила партнёрша, имеет право на часть периода родов и родительства – в дополнение к обычным отпускам.',
             "Un soldat dont la conjointe a accouché a droit à une partie de la période de naissance et de parentalité, en plus des congés habituels."),
}
S['s-pregnancy-loss'] = {
 'title': ('Pregnancy termination and stillbirth',
           'Прерывание беременности и мертворождение',
           'Interruption de grossesse et mortinaissance'),
 'summary': ('Absence from service after a pregnancy termination, and a stillbirth grant.',
             'Освобождение от службы после прерывания беременности и выплата в случае мертворождения.',
             "Absence du service après une interruption de grossesse, et une allocation en cas de mortinaissance."),
}
S['s-fertility'] = {
 'title': ('Fertility treatments, adoption and surrogacy',
           'Лечение бесплодия, усыновление и суррогатное материнство',
           'Traitements de fertilité, adoption et gestation pour autrui'),
 'summary': ('Absence from service during fertility treatments, and trips abroad for adoption.',
             'Освобождение от службы во время лечения бесплодия и поездки за границу для усыновления.',
             "Absence du service pendant les traitements de fertilité, et voyages à l'étranger pour une adoption."),
}
