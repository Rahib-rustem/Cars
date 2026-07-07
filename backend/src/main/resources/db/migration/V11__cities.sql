-- Reference cities (Azerbaijan) — used by dealers, listings, filters

CREATE TABLE cities (
    id         BIGSERIAL PRIMARY KEY,
    name_az    VARCHAR(100) NOT NULL,
    name_en    VARCHAR(100) NOT NULL,
    name_ru    VARCHAR(100) NOT NULL,
    slug       VARCHAR(100) NOT NULL UNIQUE,
    sort_order INT NOT NULL DEFAULT 0,
    is_active  BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE INDEX idx_cities_name_az ON cities (name_az);
CREATE INDEX idx_cities_active_sort ON cities (is_active, sort_order, name_az);

INSERT INTO cities (name_az, name_en, name_ru, slug, sort_order) VALUES
    ('Bakı', 'Baku', 'Баку', 'baki', 1),
    ('Gəncə', 'Ganja', 'Гянджа', 'gence', 2),
    ('Sumqayıt', 'Sumgayit', 'Сумгаит', 'sumqayit', 3),
    ('Mingəçevir', 'Mingachevir', 'Мингечаур', 'mingecevir', 4),
    ('Lənkəran', 'Lankaran', 'Ленкорань', 'lenkeran', 5),
    ('Şirvan', 'Shirvan', 'Ширван', 'shirvan', 6),
    ('Naxçıvan', 'Nakhchivan', 'Нахичевань', 'naxcivan', 7),
    ('Şəki', 'Sheki', 'Шеки', 'seki', 8),
    ('Yevlax', 'Yevlakh', 'Евлах', 'yevlax', 9),
    ('Xırdalan', 'Khirdalan', 'Хырдалан', 'xirdalan', 10),
    ('Qaraçuxur', 'Garachukhur', 'Карачухур', 'qaracuxur', 11),
    ('Şamaxı', 'Shamakhi', 'Шамаха', 'samaxi', 12),
    ('Quba', 'Guba', 'Куба', 'quba', 13),
    ('İsmayıllı', 'Ismayilli', 'Исмаиллы', 'ismayilli', 14),
    ('Ağcabədi', 'Agjabadi', 'Агджабеди', 'agcabedi', 15),
    ('Saatlı', 'Saatly', 'Сaatly', 'saatli', 16),
    ('Goranboy', 'Goranboy', 'Гoranboy', 'goranboy', 17),
    ('Bərdə', 'Barda', 'Барда', 'berde', 18),
    ('Cəlilabad', 'Jalilabad', 'Джалилабад', 'celilabad', 19),
    ('Masallı', 'Masally', 'Масаллы', 'masalli', 20),
    ('Astara', 'Astara', 'Астара', 'astara', 21),
    ('Qusar', 'Gusar', 'Кусар', 'qusar', 22),
    ('Zaqatala', 'Zagatala', 'Загатала', 'zaqatala', 23),
    ('Balakən', 'Balakan', 'Балакен', 'balaken', 24),
    ('Qəbələ', 'Gabala', 'Габала', 'qebele', 25),
    ('Oğuz', 'Oguz', 'Огуз', 'oguz', 26),
    ('Ağdaş', 'Agdash', 'Агдаш', 'agdas', 27),
    ('Ucar', 'Ujar', 'Уджар', 'ucar', 28),
    ('Kürdəmir', 'Kurdamir', 'Кюрдамир', 'kurdemir', 29),
    ('İmişli', 'Imishli', 'Имишли', 'imisli', 30),
    ('Sabirabad', 'Sabirabad', 'Сабирабад', 'sabirabad', 31),
    ('Salyan', 'Salyan', 'Сalyan', 'salyan', 32),
    ('Neftçala', 'Neftchala', 'Нефтчала', 'neftcala', 33),
    ('Hacıqabul', 'Hajigabul', 'Hajigabul', 'haciqabul', 34),
    ('Biləsuvar', 'Bilasuvar', 'Bilasuvar', 'bilesuvar', 35),
    ('Xızı', 'Khizi', 'Khizi', 'xizi', 36),
    ('Siyəzən', 'Siyazan', 'Siyazan', 'siyezen', 37),
    ('Xaçmaz', 'Khachmaz', 'Khachmaz', 'xacmaz', 38),
    ('Qax', 'Gakh', 'Gakh', 'qax', 39),
    ('Şabran', 'Shabran', 'Shabran', 'sabran', 40);
