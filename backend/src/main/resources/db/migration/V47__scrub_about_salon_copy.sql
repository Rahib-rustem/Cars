-- Remove paused showroom / salon marketing from about CMS pages.

UPDATE content_pages
SET content_json = REPLACE(
        REPLACE(
            REPLACE(
                REPLACE(
                    REPLACE(
                        REPLACE(
                            REPLACE(
                                REPLACE(
                                    REPLACE(
                                        REPLACE(
                                            REPLACE(content_json::text,
                                                'Avtoline Azərbaycan bazarında alıcı və satıcıları bir platformada birləşdirir. Məqsədimiz — etibarlı məlumat, keyfiyyətli elanlar və real salonların doğrulanması ilə avtomobil bazarında standartı yüksəltməkdir.',
                                                'Avtoline Azərbaycan bazarında alıcı və satıcıları bir platformada birləşdirir. Məqsədimiz — etibarlı məlumat və keyfiyyətli elanlarla avtomobil bazarında standartı yüksəltməkdir.'
                                            ),
                                            'Platformamız həm fərdi satıcılar, həm də rəsmi salonlar üçün nəzərdə tutulub. AI dəstəyi, VIN yoxlaması, video elanlar və ağıllı axtarış ilə hər istifadəçi özünə uyğun avtomobili daha tez tapır.',
                                            'Platformamız fərdi satıcılar və alıcılar üçündür. Elan moderasiyası, video elanlar və rahat filtrlər ilə hər istifadəçi özünə uyğun avtomobili daha tez tapır.'
                                        ),
                                        'Avtoline Azərbaycanın müasir avtomobil elan platformasıdır. AI qiymət analizi, doğrulanmış salonlar, video elanlar və şəffaf alış-satış təcrübəsi.',
                                        'Avtoline Azərbaycanın müasir avtomobil elan platformasıdır. Video elanlar, moderasiya və şəffaf alış-satış təcrübəsi.'
                                    ),
                                    'Qiymət analizi, VIN məlumatı və salon doğrulaması ilə qərar verməni asanlaşdırırıq.',
                                    'Qiymət və VIN məlumatı ilə qərar verməni asanlaşdırırıq.'
                                ),
                                'Avtoline connects buyers and sellers across Azerbaijan. We raise marketplace standards through trusted data, quality listings, and verified showrooms.',
                                'Avtoline connects buyers and sellers across Azerbaijan. We raise marketplace standards through trusted data and quality listings.'
                            ),
                            'The platform serves private sellers and official sellers alike — with AI tools, VIN checks, video listings, and smart search.',
                            'The platform is built for private sellers and buyers — with listing moderation, video listings, and convenient filters.'
                        ),
                        'Avtoline объединяет покупателей и продавцов по всему Азербайджану. Мы повышаем стандарты рынка через достоверные данные, качественные объявления и проверенные салоны.',
                        'Avtoline объединяет покупателей и продавцов по всему Азербайджану. Мы повышаем стандарты рынка через достоверные данные и качественные объявления.'
                    ),
                    'Платформа подходит частным продавцам и официальным продавецам — с поиском, проверкой VIN, видеообъявлениями и умными фильтрами.',
                    'Платформа для частных продавцов и покупателей — с модерацией объявлений, видеообъявлениями и удобными фильтрами.'
                ),
                'Avtoline — современная площадка объявлений об автомобилях в Азербайджане. AI-анализ цен, проверенные салоны, видео и прозрачные сделки.',
                'Avtoline — современная площадка объявлений об автомобилях в Азербайджане. Видео, модерация и прозрачные сделки.'
            ),
            'Анализ цен, VIN и верификация продавецов помогают принимать решения уверенно.',
            'Анализ цен и VIN помогают принимать решения уверенно.'
        ),
        'Price analysis, VIN data, and seller verification help you decide with confidence.',
        'Clear pricing and VIN data help you decide with confidence.'
    )::jsonb
WHERE page_id = 'about';
