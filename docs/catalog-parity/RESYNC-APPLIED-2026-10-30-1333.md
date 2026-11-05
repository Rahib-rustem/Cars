# K1 — JSON → DB sinxron planı

_TƏTBİQ OLUNDU — 2026-10-30 13:33, `scripts/resync-catalog-db.py`._

**Əlavə:** 0 model, 5 nəsil, 229 modifikasiya · **Düzəliş:** 0 model, 60 nəsil, 102 modifikasiya · **Toxunulmadı:** adminkada dəyişdirilmiş 0, K2 3, JSON-da təkrar mod 4, həll olunmayan istinad 0 · **Yalnız DB-də (silinmir):** 0 nəsil, 0 modifikasiya

➕ əlavə · ✏️ düzəliş · ✋ adminkada əl ilə dəyişdirilib, toxunulmur · 🔁 təkrar id · ⏸ yalnız DB-də, silinmir · ⚠️ keçildi

## LADA (VAZ)

✏️ 2101 I: formada göstərildiyi illər 'None' → '[1970, 1971, 1972, 1973, 1974, 1975, 1976, 1977, 1978, 1979, 1980, 1981, 1982, 1983, 1984, 1985, 1986, 1987, 1988, 1989]'
✏️ 2101 mod 25443 (Sedan/Benzin/654cc/70hp): variant adı '21018' → '0.7 l / 70 a.g.'; yer variantları 'None' → '[5]'; formada göstərildiyi illər 'None' → '[1970, 1971, 1972, 1973, 1974, 1975, 1976, 1977, 1978, 1979, 1980, 1981, 1982, 1983, 1984, 1985, 1986, 1987, 1988, 1989]'
➕ 2101 I: modifikasiya Sedan/Benzin/1200cc/59hp
➕ 2101 I: modifikasiya Sedan/Benzin/1200cc/64hp
➕ 2101 I: modifikasiya Sedan/Benzin/1300cc/64hp
➕ 2101 I: modifikasiya Sedan/Benzin/1300cc/69hp
✏️ 2102 I: formada göstərildiyi illər 'None' → '[1971, 1972, 1973, 1974, 1975, 1976, 1977, 1978, 1979, 1980, 1981, 1982, 1983, 1984, 1985, 1986]'
✏️ 2102 mod 30226 (Universal, 5 qapı/Benzin/1198cc/59hp): variant adı 'None' → '1.2 l / 59 a.g.'; yer variantları 'None' → '[5]'; formada göstərildiyi illər 'None' → '[1971, 1972, 1973, 1974, 1975, 1976, 1977, 1978, 1979, 1980, 1981, 1982, 1983, 1984, 1985, 1986]'
➕ 2102 I: modifikasiya Universal, 5 qapı/Benzin/1200cc/64hp
➕ 2102 I: modifikasiya Universal, 5 qapı/Benzin/1300cc/69hp
➕ 2102 I: modifikasiya Universal, 5 qapı/Benzin/1500cc/75hp
✏️ 2103 I: formada göstərildiyi illər 'None' → '[1972, 1973, 1974, 1975, 1976, 1977, 1978, 1979, 1980, 1981, 1982, 1983, 1984]'
✏️ 2103 mod 25441 (Sedan/Benzin/1198cc/64hp): variant adı '21035' → '1.2 l / 64 a.g.'; yer variantları 'None' → '[5]'; formada göstərildiyi illər 'None' → '[1972, 1973, 1974, 1975, 1976, 1977, 1978, 1979, 1980, 1981, 1982, 1983, 1984]'
➕ 2103 I: modifikasiya Sedan/Benzin/1300cc/64hp
➕ 2103 I: modifikasiya Sedan/Benzin/1300cc/69hp
➕ 2103 I: modifikasiya Sedan/Benzin/1500cc/71hp
➕ 2103 I: modifikasiya Sedan/Benzin/1500cc/75hp
➕ 2103 I: modifikasiya Sedan/Benzin/1600cc/80hp
✏️ 2104 I: formada göstərildiyi illər 'None' → '[1984, 1985, 1986, 1987, 1988, 1989, 1990, 1991, 1992, 1993, 1994, 1995, 1996, 1997, 1998, 1999, 2000, 2001, 2002, 2003, 2004, 2005, 2006, 2007, 2008, 2009, 2010, 2011, 2012]'
✏️ 2104 mod 25453 (Universal, 5 qapı/Benzin/1294cc/64hp): variant adı '2104' → '1.3 l / 64 a.g.'; yer variantları 'None' → '[5]'; formada göstərildiyi illər 'None' → '[1984, 1985, 1986, 1987, 1988, 1989, 1990, 1991, 1992, 1993, 1994, 1995, 1996, 1997, 1998, 1999, 2000, 2001, 2002, 2003, 2004, 2005, 2006, 2007, 2008, 2009, 2010, 2011, 2012]'
✏️ 2104 mod 25454 (Universal, 5 qapı/Dizel/1524cc/50hp): variant adı '21045Д' → '1.5 l / 50 a.g.'; yer variantları 'None' → '[5]'; formada göstərildiyi illər 'None' → '[1984, 1985, 1986, 1987, 1988, 1989, 1990, 1991, 1992, 1993, 1994, 1995, 1996, 1997, 1998, 1999, 2000, 2001, 2002, 2003, 2004, 2005, 2006, 2007, 2008, 2009, 2010, 2011, 2012]'
➕ 2104 I: modifikasiya Universal, 5 qapı/Benzin/1500cc/68hp
➕ 2104 I: modifikasiya Universal, 5 qapı/Benzin/1500cc/72hp
➕ 2104 I: modifikasiya Universal, 5 qapı/Benzin/1600cc/74hp
✏️ 2105 I: formada göstərildiyi illər 'None' → '[1979, 1980, 1981, 1982, 1983, 1984, 1985, 1986, 1987, 1988, 1989, 1990, 1991, 1992, 1993, 1994, 1995, 1996, 1997, 1998, 1999, 2000, 2001, 2002, 2003, 2004, 2005, 2006, 2007, 2008, 2009, 2010, 2011]'
✏️ 2105 mod 25461 (Sedan/Benzin/1198cc/59hp): variant adı '21051' → '1.2 l / 59 a.g.'; yer variantları 'None' → '[5]'; formada göstərildiyi illər 'None' → '[1979, 1980, 1981, 1982, 1983, 1984, 1985, 1986, 1987, 1988, 1989, 1990, 1991, 1992, 1993, 1994, 1995, 1996, 1997, 1998, 1999, 2000, 2001, 2002, 2003, 2004, 2005, 2006, 2007, 2008, 2009, 2010, 2011]'
✏️ 2105 mod 25473 (Sedan/Dizel/1524cc/50hp): variant adı '21055' → '1.5 l / 50 a.g.'; yer variantları 'None' → '[5]'; formada göstərildiyi illər 'None' → '[1979, 1980, 1981, 1982, 1983, 1984, 1985, 1986, 1987, 1988, 1989, 1990, 1991, 1992, 1993, 1994, 1995, 1996, 1997, 1998, 1999, 2000, 2001, 2002, 2003, 2004, 2005, 2006, 2007, 2008, 2009, 2010, 2011]'
➕ 2105 I: modifikasiya Sedan/Benzin/1200cc/64hp
➕ 2105 I: modifikasiya Sedan/Benzin/1300cc/63hp
➕ 2105 I: modifikasiya Sedan/Benzin/1300cc/64hp
➕ 2105 I: modifikasiya Sedan/Benzin/1500cc/71hp
➕ 2105 I: modifikasiya Sedan/Benzin/1500cc/75hp
➕ 2105 I: modifikasiya Sedan/Benzin/1600cc/73hp
➕ 2105 I: modifikasiya Sedan/Benzin/1600cc/74hp
➕ 2105 I: modifikasiya Sedan/Benzin/1600cc/82hp
✏️ 2106 I: formada göstərildiyi illər 'None' → '[1976, 1977, 1978, 1979, 1980, 1981, 1982, 1983, 1984, 1985, 1986, 1987, 1988, 1989, 1990, 1991, 1992, 1993, 1994, 1995, 1996, 1997, 1998, 1999, 2000, 2001, 2002, 2003, 2004, 2005, 2006]'
✏️ 2106 mod 25440 (Sedan/Benzin/1294cc/64hp): variant adı '21063' → '1.3 l / 64 a.g.'; yer variantları 'None' → '[5]'; formada göstərildiyi illər 'None' → '[1976, 1977, 1978, 1979, 1980, 1981, 1982, 1983, 1984, 1985, 1986, 1987, 1988, 1989, 1990, 1991, 1992, 1993, 1994, 1995, 1996, 1997, 1998, 1999, 2000, 2001, 2002, 2003, 2004, 2005, 2006]'
➕ 2106 I: modifikasiya Sedan/Benzin/1300cc/69hp
➕ 2106 I: modifikasiya Sedan/Benzin/1500cc/72hp
➕ 2106 I: modifikasiya Sedan/Benzin/1600cc/75hp
✏️ 2107 I: formada göstərildiyi illər 'None' → '[1982, 1983, 1984, 1985, 1986, 1987, 1988, 1989, 1990, 1991, 1992, 1993, 1994, 1995, 1996, 1997, 1998, 1999, 2000, 2001, 2002, 2003, 2004, 2005, 2006, 2007, 2008, 2009, 2010, 2011, 2012]'
✏️ 2107 mod 25481 (Sedan/Benzin/1452cc/72hp): variant adı 'None' → '1.5 l / 72 a.g.'; yer variantları 'None' → '[5]'; formada göstərildiyi illər 'None' → '[1982, 1983, 1984, 1985, 1986, 1987, 1988, 1989, 1990, 1991, 1992, 1993, 1994, 1995, 1996, 1997, 1998, 1999, 2000, 2001, 2002, 2003, 2004, 2005, 2006, 2007, 2008, 2009, 2010, 2011, 2012]'
➕ 2107 I: modifikasiya Sedan/Benzin/1600cc/75hp
➕ 2107 I: modifikasiya Sedan/Benzin/1600cc/77hp
➕ 2107 I: modifikasiya Sedan/Benzin/1700cc/75hp
✏️ 2108 I: formada göstərildiyi illər 'None' → '[1984, 1985, 1986, 1987, 1988, 1989, 1990, 1991, 1992, 1993, 1994, 1995, 1996, 1997, 1998, 1999, 2000, 2001, 2002, 2003, 2004, 2005]'
✏️ 2108 mod 9141 (Hetçbek, 3 qapı/Benzin/1100cc/54hp): variant adı 'None' → '1.1 l / 54 a.g.'; yer variantları 'None' → '[5]'; formada göstərildiyi illər 'None' → '[1984, 1985, 1986, 1987, 1988, 1989, 1990, 1991, 1992, 1993, 1994, 1995, 1996, 1997, 1998, 1999, 2000, 2001, 2002, 2003, 2004, 2005]'
➕ 2108 I: modifikasiya Hetçbek, 3 qapı/Benzin/1300cc/64hp
➕ 2108 I: modifikasiya Hetçbek, 3 qapı/Benzin/1300cc/135hp
➕ 2108 I: modifikasiya Hetçbek, 3 qapı/Benzin/1500cc/70hp
➕ 2108 I: modifikasiya Hetçbek, 3 qapı/Benzin/1500cc/78hp
✏️ 2108 mod 30231 (Kabriolet/Benzin/1100cc/54hp): variant adı 'None' → '1.1 l / 54 a.g.'; yer variantları 'None' → '[5]'; formada göstərildiyi illər 'None' → '[1984, 1985, 1986, 1987, 1988, 1989, 1990, 1991, 1992, 1993, 1994, 1995, 1996, 1997, 1998, 1999, 2000, 2001, 2002, 2003, 2004, 2005]'
➕ 2108 I: modifikasiya Kabriolet/Benzin/1500cc/70hp
✏️ 2108-34 Tarzan I: formada göstərildiyi illər 'None' → '[1997, 1998, 1999, 2000, 2001, 2002, 2003]'
✏️ 2108-34 Tarzan mod 1280 (Offroader / SUV, 3 qapı/Benzin/1690cc/80hp): variant adı 'None' → '1.7 l / 80 a.g.'; yer variantları 'None' → '[5]'; formada göstərildiyi illər 'None' → '[1997, 1998, 1999, 2000, 2001, 2002, 2003]'
✏️ 2108-34 Tarzan mod 31074 (Offroader / SUV, 3 qapı/Dizel/1905cc/75hp): variant adı 'None' → '1.9 l / 75 a.g.'; yer variantları 'None' → '[5]'; formada göstərildiyi illər 'None' → '[1997, 1998, 1999, 2000, 2001, 2002, 2003]'
➕ 2108-34 Tarzan I: modifikasiya Offroader / SUV, 3 qapı/Benzin/1700cc/83hp
➕ 2108-34 Tarzan I: modifikasiya Offroader / SUV, 3 qapı/Benzin/1800cc/82hp
➕ 2108-34 Tarzan I: modifikasiya Offroader / SUV, 3 qapı/Benzin/1800cc/85hp
✏️ 2109 I: formada göstərildiyi illər 'None' → '[1987, 1988, 1989, 1990, 1991, 1992, 1993, 1994, 1995, 1996, 1997, 1998, 1999, 2000, 2001, 2002, 2003, 2004, 2005, 2006]'
✏️ 2109 mod 1287 (Hetçbek, 5 qapı/Benzin/1099cc/54hp): variant adı 'None' → '1.1 l / 54 a.g.'; yer variantları 'None' → '[5]'; formada göstərildiyi illər 'None' → '[1987, 1988, 1989, 1990, 1991, 1992, 1993, 1994, 1995, 1996, 1997, 1998, 1999, 2000, 2001, 2002, 2003, 2004, 2005, 2006]'
➕ 2109 I: modifikasiya Hetçbek, 5 qapı/Benzin/1300cc/64hp
➕ 2109 I: modifikasiya Hetçbek, 5 qapı/Benzin/1300cc/68hp
➕ 2109 I: modifikasiya Hetçbek, 5 qapı/Benzin/1500cc/68hp
➕ 2109 I: modifikasiya Hetçbek, 5 qapı/Benzin/1500cc/69hp
➕ 2109 I: modifikasiya Hetçbek, 5 qapı/Benzin/1500cc/70hp
➕ 2109 I: modifikasiya Hetçbek, 5 qapı/Benzin/1500cc/71hp
➕ 2109 I: modifikasiya Hetçbek, 5 qapı/Benzin/1500cc/72hp
➕ 2109 I: modifikasiya Hetçbek, 5 qapı/Benzin/1500cc/73hp
➕ 2109 I: modifikasiya Hetçbek, 5 qapı/Benzin/1500cc/75hp
➕ 2109 I: modifikasiya Hetçbek, 5 qapı/Benzin/1500cc/77hp
➕ 2109 I: modifikasiya Hetçbek, 5 qapı/Benzin/1500cc/78hp
➕ 2109 I: modifikasiya Hetçbek, 5 qapı/Benzin/1600cc/81hp
✏️ 2109-34 Tarzan I: formada göstərildiyi illər 'None' → '[1997, 1998, 1999, 2000, 2001, 2002, 2003]'
✏️ 2109-34 Tarzan mod 37564 (Offroader / SUV, 5 qapı/Benzin/1690cc/80hp): variant adı 'None' → '1.7 l / 80 a.g.'; yer variantları 'None' → '[5]'; formada göstərildiyi illər 'None' → '[1997, 1998, 1999, 2000, 2001, 2002, 2003]'
➕ 2109-34 Tarzan I: modifikasiya Offroader / SUV, 5 qapı/Benzin/1800cc/85hp
✏️ 21099 I: formada göstərildiyi illər 'None' → '[1990, 1991, 1992, 1993, 1994, 1995, 1996, 1997, 1998, 1999, 2000, 2001, 2002, 2003, 2004, 2005, 2006, 2007, 2008, 2009, 2010, 2011]'
✏️ 21099 mod 25532 (Sedan/Benzin/1296cc/64hp): variant adı 'None' → '1.3 l / 64 a.g.'; yer variantları 'None' → '[5]'; formada göstərildiyi illər 'None' → '[1990, 1991, 1992, 1993, 1994, 1995, 1996, 1997, 1998, 1999, 2000, 2001, 2002, 2003, 2004, 2005, 2006, 2007, 2008, 2009, 2010, 2011]'
➕ 21099 I: modifikasiya Sedan/Benzin/1500cc/70hp
➕ 21099 I: modifikasiya Sedan/Benzin/1500cc/78hp
➕ 21099 I: modifikasiya Sedan/Benzin/1600cc/81hp
✏️ 2110 I: formada göstərildiyi illər 'None' → '[1995, 1996, 1997, 1998, 1999, 2000, 2001, 2002, 2003, 2004, 2005, 2006, 2007, 2008, 2009, 2010, 2011, 2012, 2013, 2014]'
✏️ 2110 mod 47878 (Limuzin/Benzin/1500cc/92hp): variant adı '21109 Консул' → '1.5 l / 92 a.g.'; yer variantları 'None' → '[4]'; formada göstərildiyi illər 'None' → '[1995, 1996, 1997, 1998, 1999, 2000, 2001, 2002, 2003, 2004, 2005, 2006, 2007, 2008, 2009, 2010, 2011, 2012, 2013, 2014]'
✏️ 2110 mod 47879 (Sedan/Benzin/1499cc/73hp): variant adı 'None' → '1.5 l / 73 a.g.'; yer variantları 'None' → '[5]'; formada göstərildiyi illər 'None' → '[1995, 1996, 1997, 1998, 1999, 2000, 2001, 2002, 2003, 2004, 2005, 2006, 2007, 2008, 2009, 2010, 2011, 2012, 2013, 2014]'
➕ 2110 I: modifikasiya Sedan/Benzin/1500cc/79hp
➕ 2110 I: modifikasiya Sedan/Benzin/1500cc/90hp
➕ 2110 I: modifikasiya Sedan/Benzin/1500cc/94hp
➕ 2110 I: modifikasiya Sedan/Benzin/1600cc/81hp
➕ 2110 I: modifikasiya Sedan/Benzin/1600cc/89hp
➕ 2110 I: modifikasiya Sedan/Benzin/1600cc/90hp
➕ 2110 I: modifikasiya Sedan/Benzin/1800cc/98hp
➕ 2110 I: modifikasiya Sedan/Benzin/2000cc/136hp
➕ 2110 I: modifikasiya Sedan/Benzin/2000cc/150hp
✏️ 2111 I: formada göstərildiyi illər 'None' → '[1997, 1998, 1999, 2000, 2001, 2002, 2003, 2004, 2005, 2006, 2007, 2008, 2009]'
✏️ 2111 mod 25501 (Universal, 5 qapı/Benzin/1499cc/72hp): variant adı 'None' → '1.5 l / 72 a.g.'; yer variantları 'None' → '[5]'; formada göstərildiyi illər 'None' → '[1997, 1998, 1999, 2000, 2001, 2002, 2003, 2004, 2005, 2006, 2007, 2008, 2009]'
➕ 2111 I: modifikasiya Universal, 5 qapı/Benzin/1500cc/79hp
➕ 2111 I: modifikasiya Universal, 5 qapı/Benzin/1500cc/90hp
➕ 2111 I: modifikasiya Universal, 5 qapı/Benzin/1500cc/92hp
➕ 2111 I: modifikasiya Universal, 5 qapı/Benzin/1500cc/94hp
➕ 2111 I: modifikasiya Universal, 5 qapı/Benzin/1600cc/81hp
➕ 2111 I: modifikasiya Universal, 5 qapı/Benzin/1600cc/89hp
➕ 2111 I: modifikasiya Universal, 5 qapı/Benzin/1600cc/90hp
➕ 2111 I: modifikasiya Universal, 5 qapı/Benzin/1700cc/79hp
➕ 2111 I: modifikasiya Universal, 5 qapı/Benzin/1700cc/79hp
➕ 2111 I: modifikasiya Universal, 5 qapı/Benzin/1800cc/82hp
✏️ 2111-90 Tarzan-2 I: formada göstərildiyi illər 'None' → '[1999, 2000, 2001, 2002, 2003, 2004, 2005, 2006]'
✏️ 2111-90 Tarzan-2 mod 1279 (Offroader / SUV, 5 qapı/Benzin/1690cc/81hp): variant adı 'None' → '1.7 l / 81 a.g.'; yer variantları 'None' → '[5]'; formada göstərildiyi illər 'None' → '[1999, 2000, 2001, 2002, 2003, 2004, 2005, 2006]'
➕ 2111-90 Tarzan-2 I: modifikasiya Offroader / SUV, 5 qapı/Benzin/1800cc/84hp
✏️ 2112 I: formada göstərildiyi illər 'None' → '[2000, 2001, 2002, 2003, 2004, 2005, 2006, 2007, 2008, 2009]'
✏️ 2112 mod 25511 (Hetçbek, 5 qapı/Benzin/1499cc/72hp): variant adı 'None' → '1.5 l / 72 a.g.'; yer variantları 'None' → '[5]'; formada göstərildiyi illər 'None' → '[2000, 2001, 2002, 2003, 2004, 2005, 2006, 2007, 2008, 2009]'
➕ 2112 I: modifikasiya Hetçbek, 5 qapı/Benzin/1500cc/78hp
➕ 2112 I: modifikasiya Hetçbek, 5 qapı/Benzin/1500cc/92hp
➕ 2112 I: modifikasiya Hetçbek, 5 qapı/Benzin/1500cc/94hp
➕ 2112 I: modifikasiya Hetçbek, 5 qapı/Benzin/1600cc/81hp
➕ 2112 I: modifikasiya Hetçbek, 5 qapı/Benzin/1600cc/90hp
➕ 2112 I: modifikasiya Hetçbek, 5 qapı/Benzin/1800cc/98hp
➕ 2112 I: modifikasiya Hetçbek, 5 qapı/Benzin/1800cc/123hp
✏️ 2113 I: formada göstərildiyi illər 'None' → '[2004, 2005, 2006, 2007, 2008, 2009, 2010, 2011, 2012, 2013]'
✏️ 2113 mod 9153 (Hetçbek, 3 qapı/Benzin/1500cc/79hp): variant adı 'None' → '1.5 l / 79 a.g.'; yer variantları 'None' → '[5]'; formada göstərildiyi illər 'None' → '[2004, 2005, 2006, 2007, 2008, 2009, 2010, 2011, 2012, 2013]'
➕ 2113 I: modifikasiya Hetçbek, 3 qapı/Benzin/1600cc/81hp
➕ 2113 I: modifikasiya Hetçbek, 3 qapı/Benzin/1600cc/89hp
➕ 2113 I: modifikasiya Hetçbek, 3 qapı/Benzin/1600cc/98hp
✏️ 2114 I: formada göstərildiyi illər 'None' → '[2001, 2002, 2003, 2004, 2005, 2006, 2007, 2008, 2009, 2010, 2011, 2012, 2013]'
✏️ 2114 mod 25515 (Hetçbek, 5 qapı/Benzin/1499cc/77hp): variant adı 'None' → '1.5 l / 77 a.g.'; yer variantları 'None' → '[5]'; formada göstərildiyi illər 'None' → '[2001, 2002, 2003, 2004, 2005, 2006, 2007, 2008, 2009, 2010, 2011, 2012, 2013]'
➕ 2114 I: modifikasiya Hetçbek, 5 qapı/Benzin/1600cc/81hp
➕ 2114 I: modifikasiya Hetçbek, 5 qapı/Benzin/1600cc/90hp
➕ 2114 I: modifikasiya Hetçbek, 5 qapı/Benzin/1600cc/98hp
✏️ 2115 I: formada göstərildiyi illər 'None' → '[1997, 1998, 1999, 2000, 2001, 2002, 2003, 2004, 2005, 2006, 2007, 2008, 2009, 2010, 2011, 2012]'
✏️ 2115 mod 25518 (Sedan/Benzin/1451cc/77hp): variant adı 'None' → '1.5 l / 77 a.g.'; yer variantları 'None' → '[5]'; formada göstərildiyi illər 'None' → '[1997, 1998, 1999, 2000, 2001, 2002, 2003, 2004, 2005, 2006, 2007, 2008, 2009, 2010, 2011, 2012]'
➕ 2115 I: modifikasiya Sedan/Benzin/1600cc/82hp
✏️ 2120 I: formada göstərildiyi illər 'None' → '[1999, 2000, 2001, 2002]'
✏️ 2120 mod 10330 (Minivan/Benzin/1690cc/79hp): variant adı 'None' → '1.7 l / 79 a.g.'; yer variantları 'None' → '[7]'; formada göstərildiyi illər 'None' → '[1999, 2000, 2001, 2002]'
➕ 2120 I: modifikasiya Minivan/Benzin/1800cc/80hp
✏️ 2120 I Restaylinq: formada göstərildiyi illər 'None' → '[1999, 2000, 2001, 2002, 2003, 2004, 2005, 2006]'
✏️ 2120 mod 10337 (Minivan/Benzin/1690cc/79hp): variant adı 'None' → '1.7 l / 79 a.g.'; yer variantları 'None' → '[7]'; formada göstərildiyi illər 'None' → '[1999, 2000, 2001, 2002, 2003, 2004, 2005, 2006]'
➕ 2120 I Restaylinq: modifikasiya Minivan/Benzin/1800cc/80hp
✏️ 2129 I: formada göstərildiyi illər 'None' → '[1992, 1993, 1994, 1995, 1996]'
✏️ 2129 mod 25525 (Offroader / SUV, 3 qapı/Benzin/1690cc/79hp): variant adı 'None' → '1.7 l / 79 a.g.'; yer variantları 'None' → '[5]'; formada göstərildiyi illər 'None' → '[1992, 1993, 1994, 1995, 1996]'
➕ 2129 I: modifikasiya Offroader / SUV, 3 qapı/Benzin/1800cc/82hp
✏️ EL Lada I: formada göstərildiyi illər 'None' → '[2012, 2013]'
✏️ EL Lada mod 25548 (Universal, 5 qapı/Elektro/Nonecc/82hp): variant adı 'None' → '23.0 kWh / 82 a.g.'; yer variantları 'None' → '[5]'; formada göstərildiyi illər 'None' → '[2012, 2013]'
✏️ Granta I: formada göstərildiyi illər 'None' → '[2011, 2012, 2013, 2014, 2015, 2016, 2017, 2018]'
✏️ Granta mod 25557 (Liftbek/Benzin/1596cc/87hp): variant adı 'None' → '1.6 l / 87 a.g.'; yer variantları 'None' → '[5]'; formada göstərildiyi illər 'None' → '[2011, 2012, 2013, 2014, 2015, 2016, 2017, 2018]'
➕ Granta I: modifikasiya Liftbek/Benzin/1600cc/106hp
➕ Granta I: modifikasiya Liftbek/Benzin/1600cc/98hp
➕ Granta I: modifikasiya Liftbek/Benzin/1600cc/106hp
✏️ Granta mod 25552 (Sedan/Benzin/1596cc/82hp): variant adı 'None' → '1.6 l / 82 a.g.'; yer variantları 'None' → '[5]'; formada göstərildiyi illər 'None' → '[2011, 2012, 2013, 2014, 2015, 2016, 2017, 2018]'
➕ Granta I: modifikasiya Sedan/Benzin/1600cc/87hp
➕ Granta I: modifikasiya Sedan/Benzin/1600cc/98hp
➕ Granta I: modifikasiya Sedan/Benzin/1600cc/87hp
➕ Granta I: modifikasiya Sedan/Benzin/1600cc/98hp
➕ Granta I: modifikasiya Sedan/Benzin/1600cc/106hp
➕ Granta I: modifikasiya Sedan/Benzin/1600cc/114hp
➕ Granta I: modifikasiya Sedan/Benzin/1600cc/118hp
➕ Granta I: modifikasiya Sedan/Benzin/1600cc/106hp
✏️ Granta I Restaylinq: illər '2018 – i.z.' → '2018 – 2026'; formada göstərildiyi illər 'None' → '[2011, 2012, 2013, 2014, 2015, 2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025, 2026]'
✏️ Granta mod 17745 (Hetçbek, 5 qapı/Benzin/1596cc/87hp): variant adı 'None' → '1.6 l / 87 a.g.'; yer variantları 'None' → '[5]'; formada göstərildiyi illər 'None' → '[2011, 2012, 2013, 2014, 2015, 2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025, 2026]'
➕ Granta I Restaylinq: modifikasiya Hetçbek, 5 qapı/Qaz/1600cc/90hp
➕ Granta I Restaylinq: modifikasiya Hetçbek, 5 qapı/Benzin/1600cc/106hp
➕ Granta I Restaylinq: modifikasiya Hetçbek, 5 qapı/Benzin/1600cc/106hp
➕ Granta I Restaylinq: modifikasiya Hetçbek, 5 qapı/Benzin/1600cc/98hp
✏️ Granta mod 66972 (Liftbek/Benzin/1596cc/87hp): variant adı 'None' → '1.6 l / 87 a.g.'; yer variantları 'None' → '[5]'; formada göstərildiyi illər 'None' → '[2011, 2012, 2013, 2014, 2015, 2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025, 2026]'
➕ Granta I Restaylinq: modifikasiya Liftbek/Qaz/1600cc/90hp
➕ Granta I Restaylinq: modifikasiya Liftbek/Benzin/1600cc/106hp
➕ Granta I Restaylinq: modifikasiya Liftbek/Benzin/1600cc/98hp
➕ Granta I Restaylinq: modifikasiya Liftbek/Benzin/1600cc/106hp
✏️ Granta mod 25553 (Sedan/Benzin/1596cc/87hp): variant adı 'None' → '1.6 l / 87 a.g.'; yer variantları 'None' → '[5]'; formada göstərildiyi illər 'None' → '[2011, 2012, 2013, 2014, 2015, 2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025, 2026]'
➕ Granta I Restaylinq: modifikasiya Sedan/Qaz/1600cc/90hp
➕ Granta I Restaylinq: modifikasiya Sedan/Benzin/1600cc/98hp
➕ Granta I Restaylinq: modifikasiya Sedan/Benzin/1600cc/90hp
➕ Granta I Restaylinq: modifikasiya Sedan/Benzin/1600cc/106hp
➕ Granta I Restaylinq: modifikasiya Sedan/Benzin/1600cc/106hp
✏️ Granta mod 19757 (Universal, 5 qapı/Benzin/1596cc/87hp): variant adı 'None' → '1.6 l / 87 a.g.'; yer variantları 'None' → '[5]'; formada göstərildiyi illər 'None' → '[2011, 2012, 2013, 2014, 2015, 2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025, 2026]'
➕ Granta I Restaylinq: modifikasiya Universal, 5 qapı/Qaz/1600cc/90hp
➕ Granta I Restaylinq: modifikasiya Universal, 5 qapı/Benzin/1600cc/98hp
➕ Granta I Restaylinq: modifikasiya Universal, 5 qapı/Benzin/1600cc/90hp
➕ Granta I Restaylinq: modifikasiya Universal, 5 qapı/Benzin/1600cc/106hp
➕ Granta I Restaylinq: modifikasiya Universal, 5 qapı/Benzin/1600cc/106hp
✏️ Granta Cross I: illər '2018 – i.z.' → '2018 – 2026'; formada göstərildiyi illər 'None' → '[2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025, 2026]'
✏️ Granta Cross mod 26482 (Universal, 5 qapı/Benzin/1596cc/87hp): variant adı 'None' → '1.6 l / 87 a.g.'; yer variantları 'None' → '[5]'; formada göstərildiyi illər 'None' → '[2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025, 2026]'
➕ Granta Cross I: modifikasiya Universal, 5 qapı/Benzin/1600cc/106hp
➕ Granta Cross I: modifikasiya Universal, 5 qapı/Benzin/1600cc/106hp
✏️ Granta Sport I: formada göstərildiyi illər 'None' → '[2013, 2014, 2015, 2016, 2017, 2018]'
✏️ Granta Sport mod 20281 (Sedan/Benzin/1596cc/106hp): variant adı 'None' → '1.6 l / 106 a.g.'; yer variantları 'None' → '[5]'; formada göstərildiyi illər 'None' → '[2013, 2014, 2015, 2016, 2017, 2018]'
➕ Granta Sport I: modifikasiya Sedan/Benzin/1600cc/114hp
➕ Granta Sport I: modifikasiya Sedan/Benzin/1600cc/118hp
✏️ Granta Sport I Restaylinq: illər '2023 – i.z.' → '2023 – 2026'; formada göstərildiyi illər 'None' → '[2013, 2014, 2015, 2016, 2017, 2018, 2023, 2024, 2025, 2026]'
✏️ Granta Sport mod 72544 (Liftbek/Benzin/1596cc/90hp): variant adı '1.6 MT Drive Active Comfort' → '1.6 l / 90 a.g.'; yer variantları 'None' → '[5]'; formada göstərildiyi illər 'None' → '[2013, 2014, 2015, 2016, 2017, 2018, 2023, 2024, 2025, 2026]'
➕ Granta Sport I Restaylinq: modifikasiya Liftbek/Benzin/1600cc/106hp
➕ Granta Sport I Restaylinq: modifikasiya Liftbek/Benzin/1600cc/118hp
✏️ Granta Sport mod 72547 (Sedan/Benzin/1596cc/118hp): variant adı '1.6 MT Sport'23' → '1.6 l / 118 a.g.'; yer variantları 'None' → '[5]'; formada göstərildiyi illər 'None' → '[2013, 2014, 2015, 2016, 2017, 2018, 2023, 2024, 2025, 2026]'
✏️ Iskra I: illər '2024 – i.z.' → '2024 – 2026'; formada göstərildiyi illər 'None' → '[2024, 2025, 2026]'
✏️ Iskra mod 78579 (Sedan/Benzin/1596cc/90hp): variant adı 'None' → '1.6 l / 90 a.g.'; yer variantları 'None' → '[5]'; formada göstərildiyi illər 'None' → '[2024, 2025, 2026]'
➕ Iskra I: modifikasiya Sedan/Benzin/1600cc/106hp
➕ Iskra I: modifikasiya Sedan/Benzin/1600cc/106hp
✏️ Kalina I: formada göstərildiyi illər 'None' → '[2004, 2005, 2006, 2007, 2008, 2009, 2010, 2011, 2012, 2013]'
✏️ Kalina mod 16364 (Hetçbek, 5 qapı/Benzin/1390cc/89hp): variant adı 'None' → '1.4 l / 89 a.g.'; yer variantları 'None' → '[5]'; formada göstərildiyi illər 'None' → '[2004, 2005, 2006, 2007, 2008, 2009, 2010, 2011, 2012, 2013]'
➕ Kalina I: modifikasiya Hetçbek, 5 qapı/Benzin/1600cc/81hp
➕ Kalina I: modifikasiya Hetçbek, 5 qapı/Benzin/1600cc/84hp
➕ Kalina I: modifikasiya Hetçbek, 5 qapı/Benzin/1600cc/98hp
✏️ Kalina mod 25563 (Sedan/Benzin/1390cc/89hp): variant adı 'None' → '1.4 l / 89 a.g.'; yer variantları 'None' → '[5]'; formada göstərildiyi illər 'None' → '[2004, 2005, 2006, 2007, 2008, 2009, 2010, 2011, 2012, 2013]'
➕ Kalina I: modifikasiya Sedan/Benzin/1600cc/81hp
➕ Kalina I: modifikasiya Sedan/Benzin/1600cc/84hp
➕ Kalina I: modifikasiya Sedan/Benzin/1600cc/90hp
➕ Kalina I: modifikasiya Sedan/Benzin/1600cc/98hp
✏️ Kalina mod 25564 (Universal, 5 qapı/Benzin/1390cc/89hp): variant adı 'None' → '1.4 l / 89 a.g.'; yer variantları 'None' → '[5]'; formada göstərildiyi illər 'None' → '[2004, 2005, 2006, 2007, 2008, 2009, 2010, 2011, 2012, 2013]'
➕ Kalina I: modifikasiya Universal, 5 qapı/Benzin/1600cc/81hp
➕ Kalina I: modifikasiya Universal, 5 qapı/Benzin/1600cc/84hp
➕ Kalina I: modifikasiya Universal, 5 qapı/Benzin/1600cc/98hp
✏️ Kalina II: formada göstərildiyi illər 'None' → '[2004, 2005, 2006, 2007, 2008, 2009, 2010, 2011, 2012, 2013, 2014, 2015, 2016, 2017, 2018]'
✏️ Kalina mod 17783 (Hetçbek, 5 qapı/Benzin/1596cc/87hp): variant adı 'None' → '1.6 l / 87 a.g.'; yer variantları 'None' → '[5]'; formada göstərildiyi illər 'None' → '[2004, 2005, 2006, 2007, 2008, 2009, 2010, 2011, 2012, 2013, 2014, 2015, 2016, 2017, 2018]'
➕ Kalina II: modifikasiya Hetçbek, 5 qapı/Benzin/1600cc/87hp
➕ Kalina II: modifikasiya Hetçbek, 5 qapı/Benzin/1600cc/98hp
➕ Kalina II: modifikasiya Hetçbek, 5 qapı/Benzin/1600cc/98hp
➕ Kalina II: modifikasiya Hetçbek, 5 qapı/Benzin/1600cc/106hp
➕ Kalina II: modifikasiya Hetçbek, 5 qapı/Benzin/1600cc/114hp
➕ Kalina II: modifikasiya Hetçbek, 5 qapı/Benzin/1600cc/118hp
➕ Kalina II: modifikasiya Hetçbek, 5 qapı/Benzin/1600cc/136hp
➕ Kalina II: modifikasiya Hetçbek, 5 qapı/Benzin/1600cc/106hp
✏️ Kalina mod 25583 (Universal, 5 qapı/Benzin/1596cc/87hp): variant adı 'None' → '1.6 l / 87 a.g.'; yer variantları 'None' → '[5]'; formada göstərildiyi illər 'None' → '[2004, 2005, 2006, 2007, 2008, 2009, 2010, 2011, 2012, 2013, 2014, 2015, 2016, 2017, 2018]'
➕ Kalina II: modifikasiya Universal, 5 qapı/Benzin/1600cc/87hp
➕ Kalina II: modifikasiya Universal, 5 qapı/Benzin/1600cc/98hp
➕ Kalina II: modifikasiya Universal, 5 qapı/Benzin/1600cc/98hp
➕ Kalina II: modifikasiya Universal, 5 qapı/Benzin/1600cc/106hp
➕ Kalina II: modifikasiya Universal, 5 qapı/Benzin/1600cc/106hp
✏️ Kalina Cross I: formada göstərildiyi illər 'None' → '[2014, 2015, 2016, 2017, 2018]'
✏️ Kalina Cross mod 25584 (Universal, 5 qapı/Benzin/1596cc/87hp): variant adı 'None' → '1.6 l / 87 a.g.'; yer variantları 'None' → '[5]'; formada göstərildiyi illər 'None' → '[2014, 2015, 2016, 2017, 2018]'
➕ Kalina Cross I: modifikasiya Universal, 5 qapı/Benzin/1600cc/106hp
➕ Kalina Cross I: modifikasiya Universal, 5 qapı/Benzin/1600cc/106hp
✏️ Kalina Sport I: formada göstərildiyi illər 'None' → '[2008, 2009, 2010, 2011, 2012, 2013, 2014]'
✏️ Kalina Sport mod 16372 (Hetçbek, 5 qapı/Benzin/1390cc/89hp): variant adı 'None' → '1.4 l / 89 a.g.'; yer variantları 'None' → '[5]'; formada göstərildiyi illər 'None' → '[2008, 2009, 2010, 2011, 2012, 2013, 2014]'
➕ Kalina Sport I: modifikasiya Hetçbek, 5 qapı/Benzin/1600cc/98hp
✏️ Kalina Sport II: formada göstərildiyi illər 'None' → '[2008, 2009, 2010, 2011, 2012, 2013, 2014, 2015, 2016, 2017, 2018]'
✏️ Kalina Sport mod 16374 (Hetçbek, 5 qapı/Benzin/1596cc/106hp): variant adı 'None' → '1.6 l / 106 a.g.'; yer variantları 'None' → '[5]'; formada göstərildiyi illər 'None' → '[2008, 2009, 2010, 2011, 2012, 2013, 2014, 2015, 2016, 2017, 2018]'
➕ Kalina Sport II: modifikasiya Hetçbek, 5 qapı/Benzin/1600cc/114hp
➕ Kalina Sport II: modifikasiya Hetçbek, 5 qapı/Benzin/1600cc/118hp
➕ Kalina Sport II: modifikasiya Hetçbek, 5 qapı/Benzin/1600cc/136hp
✏️ Largus I: formada göstərildiyi illər 'None' → '[2012, 2013, 2014, 2015, 2016, 2017, 2018, 2019, 2020, 2021]'
✏️ Largus mod 25593 (Furqon/Benzin/1598cc/84hp): variant adı 'None' → '1.6 l / 84 a.g.'; yer variantları 'None' → '[2]'; formada göstərildiyi illər 'None' → '[2012, 2013, 2014, 2015, 2016, 2017, 2018, 2019, 2020, 2021]'
✏️ Largus mod 25592 (Furqon/Qaz/1596cc/106hp): variant adı 'None' → '1.6 l / 106 a.g.'; yer variantları 'None' → '[2]'; formada göstərildiyi illər 'None' → '[2012, 2013, 2014, 2015, 2016, 2017, 2018, 2019, 2020, 2021]'
➕ Largus I: modifikasiya Furqon/Benzin/1600cc/87hp
➕ Largus I: modifikasiya Furqon/Benzin/1600cc/102hp
➕ Largus I: modifikasiya Furqon/Benzin/1600cc/105hp
➕ Largus I: modifikasiya Furqon/Benzin/1600cc/106hp
✏️ Largus mod 25594 (Universal, 5 qapı/Benzin/1598cc/84hp): variant adı 'None' → '1.6 l / 84 a.g.'; yer variantları 'None' → '[5, 7]'; formada göstərildiyi illər 'None' → '[2012, 2013, 2014, 2015, 2016, 2017, 2018, 2019, 2020, 2021]'
✏️ Largus mod 25591 (Universal, 5 qapı/Qaz/1596cc/106hp): variant adı 'None' → '1.6 l / 106 a.g.'; yer variantları 'None' → '[5, 7]'; formada göstərildiyi illər 'None' → '[2012, 2013, 2014, 2015, 2016, 2017, 2018, 2019, 2020, 2021]'
➕ Largus I: modifikasiya Universal, 5 qapı/Benzin/1600cc/87hp
➕ Largus I: modifikasiya Universal, 5 qapı/Benzin/1600cc/102hp
➕ Largus I: modifikasiya Universal, 5 qapı/Benzin/1600cc/105hp
➕ Largus I: modifikasiya Universal, 5 qapı/Benzin/1600cc/106hp
✏️ Largus I Restaylinq: illər '2021 – i.z.' → '2021 – 2026'; formada göstərildiyi illər 'None' → '[2012, 2013, 2014, 2015, 2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025, 2026]'
✏️ Largus mod 75558 (Furqon/Benzin/1596cc/90hp): variant adı 'None' → '1.6 l / 90 a.g.'; yer variantları 'None' → '[2]'; formada göstərildiyi illər 'None' → '[2012, 2013, 2014, 2015, 2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025, 2026]'
➕ Largus I Restaylinq: modifikasiya Furqon/Benzin/1600cc/106hp
✏️ Largus mod 14290 (Universal, 5 qapı/Benzin/1596cc/87hp): variant adı 'None' → '1.6 l / 87 a.g.'; yer variantları 'None' → '[5, 7]'; formada göstərildiyi illər 'None' → '[2012, 2013, 2014, 2015, 2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025, 2026]'
✏️ Largus mod 78580 (Universal, 5 qapı/Elektro/Nonecc/150hp): variant adı 'None' → '61.0 kWh / 150 a.g.'; yer variantları 'None' → '[5, 7]'; formada göstərildiyi illər 'None' → '[2012, 2013, 2014, 2015, 2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025, 2026]'
➕ Largus I Restaylinq: modifikasiya Universal, 5 qapı/Elektro/Nonecc/150hp
➕ Largus I Restaylinq: modifikasiya Universal, 5 qapı/Benzin/1600cc/90hp
➕ Largus I Restaylinq: modifikasiya Universal, 5 qapı/Benzin/1600cc/106hp
➕ Largus Cross: nəsil I (2012 – 2021)
➕ Largus Cross I: modifikasiya Universal, 5 qapı/Benzin/1600cc/84hp
➕ Largus Cross I: modifikasiya Universal, 5 qapı/Benzin/1600cc/87hp
➕ Largus Cross I: modifikasiya Universal, 5 qapı/Benzin/1600cc/102hp
➕ Largus Cross I: modifikasiya Universal, 5 qapı/Benzin/1600cc/105hp
➕ Largus Cross I: modifikasiya Universal, 5 qapı/Benzin/1600cc/106hp
➕ Largus Cross I: modifikasiya Universal, 5 qapı/Qaz/1600cc/106hp
✏️ Largus Cross I Restaylinq: formada göstərildiyi illər 'None' → '[2012, 2013, 2014, 2015, 2016, 2017, 2018, 2019, 2020, 2021]'
✏️ Largus Cross mod 83041 (Universal, 5 qapı/Benzin/1596cc/106hp): variant adı 'Largus Cross' → '1.6 l / 106 a.g.'; yer variantları 'None' → '[5]'; formada göstərildiyi illər 'None' → '[2012, 2013, 2014, 2015, 2016, 2017, 2018, 2019, 2020, 2021]'
✏️ Niva I: formada göstərildiyi illər 'None' → '[1977, 1978, 1979, 1980, 1981, 1982, 1983, 1984, 1985, 1986, 1987, 1988, 1989, 1990, 1991, 1992, 1993, 1994, 1995]'
✏️ Niva mod 66967 (Offroader / SUV, 3 qapı/Benzin/1580cc/75hp): variant adı 'None' → '1.6 l / 75 a.g.'; yer variantları 'None' → '[5]'; formada göstərildiyi illər 'None' → '[1977, 1978, 1979, 1980, 1981, 1982, 1983, 1984, 1985, 1986, 1987, 1988, 1989, 1990, 1991, 1992, 1993, 1994, 1995]'
➕ Niva I: modifikasiya Offroader / SUV, 3 qapı/Benzin/1700cc/80hp
✏️ Niva I Restaylinq: formada göstərildiyi illər 'None' → '[1977, 1978, 1979, 1980, 1981, 1982, 1983, 1984, 1985, 1986, 1987, 1988, 1989, 1990, 1991, 1992, 1993, 1994, 1995, 1996, 1997, 1998, 1999, 2000, 2001, 2002, 2003, 2004, 2005, 2006, 2007, 2008, 2009, 2010, 2011, 2012, 2013, 2014, 2015, 2016, 2017, 2018, 2019]'
✏️ Niva mod 82252 (Offroader / SUV, 3 qapı/Benzin/1600cc/80hp): variant adı 'None' → '1.6 l / 80 a.g.'; cc '1690' → '1600'; qapı '5' → '3'; yer variantları 'None' → '[4, 5]'; formada göstərildiyi illər 'None' → '[1977, 1978, 1979, 1980, 1981, 1982, 1983, 1984, 1985, 1986, 1987, 1988, 1989, 1990, 1991, 1992, 1993, 1994, 1995, 1996, 1997, 1998, 1999, 2000, 2001, 2002, 2003, 2004, 2005, 2006, 2007, 2008, 2009, 2010, 2011, 2012, 2013, 2014, 2015, 2016, 2017, 2018, 2019]'
✏️ Niva mod 81542 (Offroader / SUV, 3 qapı/Dizel/1900cc/75hp): variant adı 'None' → '1.9 l / 75 a.g.'; yer variantları 'None' → '[4, 5]'; formada göstərildiyi illər 'None' → '[1977, 1978, 1979, 1980, 1981, 1982, 1983, 1984, 1985, 1986, 1987, 1988, 1989, 1990, 1991, 1992, 1993, 1994, 1995, 1996, 1997, 1998, 1999, 2000, 2001, 2002, 2003, 2004, 2005, 2006, 2007, 2008, 2009, 2010, 2011, 2012, 2013, 2014, 2015, 2016, 2017, 2018, 2019]'
➕ Niva I Restaylinq: modifikasiya Offroader / SUV, 3 qapı/Benzin/1700cc/80hp
➕ Niva I Restaylinq: modifikasiya Offroader / SUV, 3 qapı/Benzin/1700cc/83hp
✏️ Niva mod 82250 (Offroader / SUV, 5 qapı/Benzin/1690cc/80hp): variant adı 'None' → '1.7 l / 80 a.g.'; yer variantları 'None' → '[5]'; formada göstərildiyi illər 'None' → '[1977, 1978, 1979, 1980, 1981, 1982, 1983, 1984, 1985, 1986, 1987, 1988, 1989, 1990, 1991, 1992, 1993, 1994, 1995, 1996, 1997, 1998, 1999, 2000, 2001, 2002, 2003, 2004, 2005, 2006, 2007, 2008, 2009, 2010, 2011, 2012, 2013, 2014, 2015, 2016, 2017, 2018, 2019]'
✏️ Niva I Restaylinq 2: formada göstərildiyi illər 'None' → '[1977, 1978, 1979, 1980, 1981, 1982, 1983, 1984, 1985, 1986, 1987, 1988, 1989, 1990, 1991, 1992, 1993, 1994, 1995, 1996, 1997, 1998, 1999, 2000, 2001, 2002, 2003, 2004, 2005, 2006, 2007, 2008, 2009, 2010, 2011, 2012, 2013, 2014, 2015, 2016, 2017, 2018, 2019, 2020, 2021]'
✏️ Niva mod 25545 (Offroader / SUV, 3 qapı/Benzin/1690cc/83hp): variant adı 'None' → '1.7 l / 83 a.g.'; yer variantları 'None' → '[5]'; formada göstərildiyi illər 'None' → '[1977, 1978, 1979, 1980, 1981, 1982, 1983, 1984, 1985, 1986, 1987, 1988, 1989, 1990, 1991, 1992, 1993, 1994, 1995, 1996, 1997, 1998, 1999, 2000, 2001, 2002, 2003, 2004, 2005, 2006, 2007, 2008, 2009, 2010, 2011, 2012, 2013, 2014, 2015, 2016, 2017, 2018, 2019, 2020, 2021]'
✏️ Niva mod 25631 (Offroader / SUV, 5 qapı/Benzin/1690cc/83hp): variant adı 'None' → '1.7 l / 83 a.g.'; yer variantları 'None' → '[5]'; formada göstərildiyi illər 'None' → '[1977, 1978, 1979, 1980, 1981, 1982, 1983, 1984, 1985, 1986, 1987, 1988, 1989, 1990, 1991, 1992, 1993, 1994, 1995, 1996, 1997, 1998, 1999, 2000, 2001, 2002, 2003, 2004, 2005, 2006, 2007, 2008, 2009, 2010, 2011, 2012, 2013, 2014, 2015, 2016, 2017, 2018, 2019, 2020, 2021]'
✏️ Niva I Restaylinq 3: illər '2021 – i.z.' → '2021 – 2026'; formada göstərildiyi illər 'None' → '[1977, 1978, 1979, 1980, 1981, 1982, 1983, 1984, 1985, 1986, 1987, 1988, 1989, 1990, 1991, 1992, 1993, 1994, 1995, 1996, 1997, 1998, 1999, 2000, 2001, 2002, 2003, 2004, 2005, 2006, 2007, 2008, 2009, 2010, 2011, 2012, 2013, 2014, 2015, 2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025, 2026]'
✏️ Niva mod 83253 (Offroader / SUV, 3 qapı/Benzin/1690cc/83hp): variant adı 'Legend' → '1.7 l / 83 a.g.'; yer variantları 'None' → '[4]'; formada göstərildiyi illər 'None' → '[1977, 1978, 1979, 1980, 1981, 1982, 1983, 1984, 1985, 1986, 1987, 1988, 1989, 1990, 1991, 1992, 1993, 1994, 1995, 1996, 1997, 1998, 1999, 2000, 2001, 2002, 2003, 2004, 2005, 2006, 2007, 2008, 2009, 2010, 2011, 2012, 2013, 2014, 2015, 2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025, 2026]'
✏️ Niva mod 83297 (Offroader / SUV, 5 qapı/Benzin/1690cc/83hp): variant adı 'Legend' → '1.7 l / 83 a.g.'; yer variantları 'None' → '[5]'; formada göstərildiyi illər 'None' → '[1977, 1978, 1979, 1980, 1981, 1982, 1983, 1984, 1985, 1986, 1987, 1988, 1989, 1990, 1991, 1992, 1993, 1994, 1995, 1996, 1997, 1998, 1999, 2000, 2001, 2002, 2003, 2004, 2005, 2006, 2007, 2008, 2009, 2010, 2011, 2012, 2013, 2014, 2015, 2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025, 2026]'
✏️ Niva Bronto I: illər '2009 – i.z.' → '2009 – 2026'; formada göstərildiyi illər 'None' → '[2009, 2010, 2011, 2012, 2013, 2014, 2015, 2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025, 2026]'
✏️ Niva Bronto mod 82361 (Offroader / SUV, 3 qapı/Benzin/1690cc/83hp): variant adı 'None' → '1.7 l / 83 a.g.'; yer variantları 'None' → '[4]'; formada göstərildiyi illər 'None' → '[2009, 2010, 2011, 2012, 2013, 2014, 2015, 2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025, 2026]'
✏️ Niva Pickup (2328/2329) I: formada göstərildiyi illər 'None' → '[1995, 1996, 1997, 1998, 1999, 2000, 2001, 2002, 2003, 2004, 2005, 2006, 2007, 2008, 2009, 2010, 2011, 2012, 2013, 2014, 2015, 2016, 2017, 2018, 2019]' (+şəkil)
✏️ Niva Pickup (2328/2329) mod 25547 (Pikap, tək kabin/Benzin/1690cc/79hp): variant adı 'None' → '1.7 l / 79 a.g.'; yer variantları 'None' → '[2]'; formada göstərildiyi illər 'None' → '[1995, 1996, 1997]'; nəsil 'I' → 'I'
✏️ Niva Pickup (2328/2329) mod 25527 (Pikap, bir yarım kabin/Benzin/1700cc/79hp): variant adı 'None' → '1.7 l / 79 a.g.'; cc '1690' → '1700'; yer variantları 'None' → '[2, 4]'; formada göstərildiyi illər 'None' → '[1995, 1996, 1997, 1998, 1999, 2000, 2001, 2002, 2003, 2004, 2005, 2006, 2007, 2008, 2009, 2010, 2011, 2012, 2013, 2014, 2015, 2016, 2017, 2018, 2019]'; şəkil
➕ Niva Pickup (2328/2329) I: modifikasiya Pikap, bir yarım kabin/Benzin/1700cc/81hp
➕ Niva Pickup (2328/2329) I: modifikasiya Pikap, bir yarım kabin/Benzin/1700cc/83hp
➕ Niva Pickup (2328/2329) I: modifikasiya Pikap, bir yarım kabin/Benzin/1800cc/82hp
✏️ Niva Travel I: formada göstərildiyi illər 'None' → '[2020, 2021]'
✏️ Niva Travel mod 30056 (Offroader / SUV, 5 qapı/Benzin/1690cc/80hp): variant adı 'None' → '1.7 l / 80 a.g.'; yer variantları 'None' → '[5]'; formada göstərildiyi illər 'None' → '[2020, 2021]'
✏️ Niva Travel I Restaylinq: illər '2020 – i.z.' → '2020 – 2026'; formada göstərildiyi illər 'None' → '[2020, 2021, 2022, 2023, 2024, 2025, 2026]'
✏️ Niva Travel mod 25598 (Offroader / SUV, 5 qapı/Benzin/1690cc/80hp): variant adı 'None' → '1.7 l / 80 a.g.'; yer variantları 'None' → '[5]'; formada göstərildiyi illər 'None' → '[2020, 2021, 2022, 2023, 2024, 2025, 2026]'
✏️ Niva Travel I Restaylinq 2: illər '2025 – i.z.' → '2025 – 2026'; formada göstərildiyi illər 'None' → '[2020, 2021, 2022, 2023, 2024, 2025, 2026]'
✏️ Niva Travel mod 81465 (Offroader / SUV, 5 qapı/Benzin/1790cc/90hp): variant adı 'None' → '1.8 l / 90 a.g.'; yer variantları 'None' → '[5]'; formada göstərildiyi illər 'None' → '[2020, 2021, 2022, 2023, 2024, 2025, 2026]'
✏️ Oka I: formada göstərildiyi illər 'None' → '[1987, 1988, 1989, 1990, 1991, 1992, 1993, 1994, 1995, 1996, 1997, 1998, 1999, 2000, 2001, 2002, 2003, 2004, 2005, 2006, 2007, 2008]'
✏️ Oka mod 25539 (Furqon/Benzin/800cc/35hp): variant adı '11113-271 Toyma' → '0.8 l / 35 a.g.'; cc '749' → '800'; yer variantları 'None' → '[2]'; formada göstərildiyi illər 'None' → '[1987, 1988, 1989, 1990, 1991, 1992, 1993, 1994, 1995, 1996, 1997, 1998, 1999, 2000, 2001, 2002, 2003, 2004, 2005, 2006, 2007, 2008]'
✏️ Oka mod 9157 (Hetçbek, 3 qapı/Benzin/649cc/29hp): variant adı '1111' → '0.6 l / 29 a.g.'; yer variantları 'None' → '[4]'; formada göstərildiyi illər 'None' → '[1987, 1988, 1989, 1990, 1991, 1992, 1993, 1994, 1995, 1996, 1997, 1998, 1999, 2000, 2001, 2002, 2003, 2004, 2005, 2006, 2007, 2008]'
➕ Oka I: modifikasiya Hetçbek, 3 qapı/Benzin/700cc/33hp
➕ Oka I: modifikasiya Hetçbek, 3 qapı/Benzin/800cc/35hp
➕ Oka I: modifikasiya Hetçbek, 3 qapı/Benzin/1000cc/53hp
➕ Oka I: modifikasiya Hetçbek, 3 qapı/Benzin/1100cc/49hp
✏️ Oka mod 25540 (Pikap, tək kabin/Benzin/800cc/35hp): variant adı 'АСМ-1128' → '0.8 l / 35 a.g.'; cc '749' → '800'; yer variantları 'None' → '[2]'; formada göstərildiyi illər 'None' → '[1987, 1988, 1989, 1990, 1991, 1992, 1993, 1994, 1995, 1996, 1997, 1998, 1999, 2000, 2001, 2002, 2003, 2004, 2005, 2006, 2007, 2008]'
✏️ Priora I: formada göstərildiyi illər 'None' → '[2007, 2008, 2009, 2010, 2011, 2012, 2013]'
✏️ Priora mod 9163 (Hetçbek, 3 qapı/Benzin/1596cc/98hp): variant adı 'None' → '1.6 l / 98 a.g.'; yer variantları 'None' → '[5]'; formada göstərildiyi illər 'None' → '[2007, 2008, 2009, 2010, 2011, 2012, 2013]'
✏️ Priora mod 25602 (Hetçbek, 5 qapı/Benzin/1596cc/81hp): variant adı 'None' → '1.6 l / 81 a.g.'; yer variantları 'None' → '[5]'; formada göstərildiyi illər 'None' → '[2007, 2008, 2009, 2010, 2011, 2012, 2013]'
➕ Priora I: modifikasiya Hetçbek, 5 qapı/Benzin/1600cc/87hp
➕ Priora I: modifikasiya Hetçbek, 5 qapı/Benzin/1600cc/98hp
➕ Priora I: modifikasiya Hetçbek, 5 qapı/Benzin/1800cc/106hp
✏️ Priora mod 25599 (Sedan/Benzin/1596cc/81hp): variant adı 'None' → '1.6 l / 81 a.g.'; yer variantları 'None' → '[5]'; formada göstərildiyi illər 'None' → '[2007, 2008, 2009, 2010, 2011, 2012, 2013]'
➕ Priora I: modifikasiya Sedan/Benzin/1600cc/87hp
➕ Priora I: modifikasiya Sedan/Benzin/1600cc/98hp
➕ Priora I: modifikasiya Sedan/Benzin/1800cc/106hp
✏️ Priora mod 16913 (Universal, 5 qapı/Benzin/1596cc/98hp): variant adı 'None' → '1.6 l / 98 a.g.'; yer variantları 'None' → '[5]'; formada göstərildiyi illər 'None' → '[2007, 2008, 2009, 2010, 2011, 2012, 2013]'
✏️ Priora I Restaylinq: formada göstərildiyi illər 'None' → '[2007, 2008, 2009, 2010, 2011, 2012, 2013, 2014, 2015, 2016, 2017, 2018]'
✏️ Priora mod 9165 (Hetçbek, 3 qapı/Benzin/1596cc/98hp): variant adı 'None' → '1.6 l / 98 a.g.'; yer variantları 'None' → '[5]'; formada göstərildiyi illər 'None' → '[2007, 2008, 2009, 2010, 2011, 2012, 2013, 2014, 2015, 2016, 2017, 2018]'
➕ Priora I Restaylinq: modifikasiya Hetçbek, 3 qapı/Benzin/1600cc/106hp
✏️ Priora mod 31976 (Hetçbek, 5 qapı/Benzin/1596cc/87hp): variant adı 'None' → '1.6 l / 87 a.g.'; yer variantları 'None' → '[5]'; formada göstərildiyi illər 'None' → '[2007, 2008, 2009, 2010, 2011, 2012, 2013, 2014, 2015, 2016, 2017, 2018]'
➕ Priora I Restaylinq: modifikasiya Hetçbek, 5 qapı/Benzin/1600cc/98hp
➕ Priora I Restaylinq: modifikasiya Hetçbek, 5 qapı/Benzin/1600cc/106hp
➕ Priora I Restaylinq: modifikasiya Hetçbek, 5 qapı/Benzin/1800cc/123hp
➕ Priora I Restaylinq: modifikasiya Hetçbek, 5 qapı/Benzin/1600cc/106hp
✏️ Priora mod 47912 (Sedan/Benzin/1596cc/87hp): variant adı 'None' → '1.6 l / 87 a.g.'; yer variantları 'None' → '[5]'; formada göstərildiyi illər 'None' → '[2007, 2008, 2009, 2010, 2011, 2012, 2013, 2014, 2015, 2016, 2017, 2018]'
➕ Priora I Restaylinq: modifikasiya Sedan/Benzin/1600cc/98hp
➕ Priora I Restaylinq: modifikasiya Sedan/Benzin/1600cc/106hp
➕ Priora I Restaylinq: modifikasiya Sedan/Benzin/1800cc/123hp
➕ Priora I Restaylinq: modifikasiya Sedan/Benzin/1600cc/106hp
✏️ Priora mod 47914 (Universal, 5 qapı/Benzin/1596cc/98hp): variant adı 'None' → '1.6 l / 98 a.g.'; yer variantları 'None' → '[5]'; formada göstərildiyi illər 'None' → '[2007, 2008, 2009, 2010, 2011, 2012, 2013, 2014, 2015, 2016, 2017, 2018]'
➕ Priora I Restaylinq: modifikasiya Universal, 5 qapı/Benzin/1600cc/106hp
➕ Priora I Restaylinq: modifikasiya Universal, 5 qapı/Benzin/1600cc/106hp
➕ Priora I Restaylinq: modifikasiya Universal, 5 qapı/Benzin/1800cc/123hp
✏️ Revolution Sport: formada göstərildiyi illər 'None' → '[2003, 2004]'
✏️ Revolution mod 66978 (Spidster/Benzin/1596cc/165hp): variant adı 'None' → '1.6 l / 165 a.g.'; yer variantları 'None' → '[1]'; formada göstərildiyi illər 'None' → '[2003, 2004]'
✏️ Revolution SuperSport: formada göstərildiyi illər 'None' → '[2003, 2004, 2006]'
✏️ Revolution mod 25610 (Spidster/Benzin/1596cc/215hp): variant adı 'None' → '1.6 l / 215 a.g.'; yer variantları 'None' → '[1]'; formada göstərildiyi illər 'None' → '[2003, 2004, 2006]'
➕ Vesta: nəsil I (2015 – 2022) — öz id-si 32-2015 (mənbə id 32 təkrarlanır, K2)
➕ Vesta I: modifikasiya Sedan/Benzin/1600cc/113hp
✏️ Vesta mod 25611 (Sedan/Benzin/1600cc/106hp): variant adı 'None' → '1.6 l / 106 a.g.'; cc '1596' → '1600'; yer variantları 'None' → '[5]'; formada göstərildiyi illər 'None' → '[2015, 2016, 2017, 2018, 2019, 2020, 2021, 2022]'; nəsil 'I (2181 )' → 'I'; şəkil
➕ Vesta I: modifikasiya Sedan/Benzin/1800cc/122hp
➕ Vesta I: modifikasiya Sedan/Benzin/1600cc/106hp
➕ Vesta I: modifikasiya Sedan/Benzin/1800cc/122hp
✏️ Vesta mod 17167 (Sedan/Qaz/1600cc/106hp): variant adı 'None' → '1.6 l / 106 a.g.'; cc '1596' → '1600'; yer variantları 'None' → '[5]'; formada göstərildiyi illər 'None' → '[2015, 2016, 2017, 2018, 2019, 2020, 2021, 2022]'; nəsil 'I (2181 )' → 'I'; şəkil
✏️ Vesta I Restaylinq: illər '2022 – i.z.' → '2022 – 2026'; formada göstərildiyi illər 'None' → '[2015, 2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025, 2026]'
✏️ Vesta mod 66979 (Sedan/Benzin/1596cc/90hp): variant adı 'None' → '1.6 l / 90 a.g.'; yer variantları 'None' → '[5]'; formada göstərildiyi illər 'None' → '[2015, 2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025, 2026]'
➕ Vesta I Restaylinq: modifikasiya Sedan/Benzin/1600cc/113hp
➕ Vesta I Restaylinq: modifikasiya Sedan/Benzin/1800cc/122hp
➕ Vesta I Restaylinq: modifikasiya Sedan/Benzin/1600cc/106hp
✏️ Vesta Cross I: formada göstərildiyi illər 'None' → '[2018, 2019, 2020, 2021, 2022]'
✏️ Vesta Cross mod 82040 (Sedan/Benzin/1596cc/106hp): variant adı 'None' → '1.6 l / 106 a.g.'; yer variantları 'None' → '[5]'; formada göstərildiyi illər 'None' → '[2018, 2019, 2020, 2021, 2022]'
➕ Vesta Cross I: modifikasiya Sedan/Benzin/1800cc/122hp
➕ Vesta Cross I: modifikasiya Sedan/Benzin/1600cc/113hp
➕ Vesta Cross I: modifikasiya Sedan/Benzin/1800cc/122hp
➕ Vesta Cross: nəsil I Restaylinq (2180) (2022 – 2026)
➕ Vesta Cross I Restaylinq (2180): modifikasiya Sedan/Benzin/1600cc/106hp
➕ Vesta Cross I Restaylinq (2180): modifikasiya Sedan/Benzin/1800cc/122hp
➕ Vesta Cross I Restaylinq (2180): modifikasiya Sedan/Benzin/1800cc/122hp
✏️ Vesta SW I: formada göstərildiyi illər 'None' → '[2015, 2016, 2017, 2018, 2019, 2020, 2021, 2022]'
✏️ Vesta SW mod 22799 (Universal, 5 qapı/Benzin/1596cc/106hp): variant adı 'None' → '1.6 l / 106 a.g.'; yer variantları 'None' → '[5]'; formada göstərildiyi illər 'None' → '[2015, 2016, 2017, 2018, 2019, 2020, 2021, 2022]'
➕ Vesta SW I: modifikasiya Universal, 5 qapı/Benzin/1800cc/122hp
➕ Vesta SW I: modifikasiya Universal, 5 qapı/Benzin/1600cc/106hp
➕ Vesta SW I: modifikasiya Universal, 5 qapı/Benzin/1800cc/122hp
➕ Vesta SW I: modifikasiya Universal, 5 qapı/Benzin/1600cc/113hp
✏️ Vesta SW I Restaylinq: illər '2022 – i.z.' → '2022 – 2026'; formada göstərildiyi illər 'None' → '[2015, 2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025, 2026]'
✏️ Vesta SW mod 80273 (Universal, 5 qapı/Benzin/1596cc/90hp): variant adı 'None' → '1.6 l / 90 a.g.'; yer variantları 'None' → '[5]'; formada göstərildiyi illər 'None' → '[2015, 2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025, 2026]'
➕ Vesta SW I Restaylinq: modifikasiya Universal, 5 qapı/Benzin/1600cc/113hp
➕ Vesta SW I Restaylinq: modifikasiya Universal, 5 qapı/Benzin/1800cc/122hp
➕ Vesta SW I Restaylinq: modifikasiya Universal, 5 qapı/Benzin/1600cc/106hp
➕ Vesta SW I Restaylinq: modifikasiya Universal, 5 qapı/Benzin/1600cc/118hp
➕ XRAY: nəsil I (2015 – 2022) — öz id-si 32-2015 (mənbə id 32 təkrarlanır, K2)
➕ XRAY I: modifikasiya Hetçbek, 5 qapı/Benzin/1600cc/113hp
➕ XRAY I: modifikasiya Hetçbek, 5 qapı/Benzin/1800cc/122hp
✏️ XRAY mod 17804 (Hetçbek, 5 qapı/Benzin/1600cc/106hp): variant adı 'None' → '1.6 l / 106 a.g.'; cc '1596' → '1600'; yer variantları 'None' → '[5]'; formada göstərildiyi illər 'None' → '[2015, 2016, 2017, 2018, 2019, 2020, 2021, 2022]'; nəsil 'I (2181 )' → 'I'; şəkil
➕ XRAY I: modifikasiya Hetçbek, 5 qapı/Benzin/1600cc/110hp
➕ XRAY I: modifikasiya Hetçbek, 5 qapı/Benzin/1800cc/122hp
➕ XRAY Cross: nəsil I (2015 – 2022) — öz id-si 32-2015 (mənbə id 32 təkrarlanır, K2)
✏️ XRAY Cross mod 25621 (Offroader / SUV, 5 qapı/Benzin/1600cc/106hp): variant adı 'None' → '1.6 l / 106 a.g.'; cc '1596' → '1600'; yer variantları 'None' → '[5]'; formada göstərildiyi illər 'None' → '[2015, 2016, 2017, 2018, 2019, 2020, 2021, 2022]'; nəsil 'I (2181 )' → 'I'; şəkil
➕ XRAY Cross I: modifikasiya Offroader / SUV, 5 qapı/Benzin/1800cc/122hp
➕ XRAY Cross I: modifikasiya Offroader / SUV, 5 qapı/Benzin/1600cc/113hp
✏️ 2112-90 Tarzan-2 I: formada göstərildiyi illər 'None' → '[1999, 2000, 2001, 2002, 2003, 2004, 2005, 2006]'
✏️ 2112-90 Tarzan-2 mod 1278 (Offroader / SUV, 5 qapı/Benzin/1700cc/83hp): qapı 'None' → '5'; yer variantları 'None' → '[5]'; formada göstərildiyi illər 'None' → '[1999, 2000, 2001, 2002, 2003, 2004, 2005, 2006]'
✏️ 2112-90 Tarzan-2 mod 25258 (Offroader / SUV, 5 qapı/Benzin/1800cc/84hp): qapı 'None' → '5'; yer variantları 'None' → '[5]'; formada göstərildiyi illər 'None' → '[1999, 2000, 2001, 2002, 2003, 2004, 2005, 2006]'
✏️ Vesta Sport I: formada göstərildiyi illər 'None' → '[2015, 2016, 2017, 2018, 2019, 2020, 2021, 2022]'
✏️ Vesta Sport mod 79821 (Sedan/Benzin/1800cc/145hp): yer variantları 'None' → '[5]'; formada göstərildiyi illər 'None' → '[2015, 2016, 2017, 2018, 2019, 2020, 2021, 2022]'
✏️ Vesta Sport I Restaylinq: formada göstərildiyi illər 'None' → '[2015, 2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025, 2026]'
✏️ Vesta Sport mod 79819 (Sedan/Benzin/1600cc/118hp): yer variantları 'None' → '[5]'; formada göstərildiyi illər 'None' → '[2015, 2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025, 2026]'
✏️ Vesta SW Cross I (2181 ): formada göstərildiyi illər 'None' → '[2015, 2016, 2017, 2018, 2019, 2020, 2021, 2022]'
✏️ Vesta SW Cross mod 82491 (Universal, 5 qapı/Benzin/1600cc/106hp): qapı 'None' → '5'; yer variantları 'None' → '[5]'; formada göstərildiyi illər 'None' → '[2015, 2016, 2017, 2018, 2019, 2020, 2021, 2022]'
✏️ Vesta SW Cross mod 82464 (Universal, 5 qapı/Benzin/1800cc/122hp): qapı 'None' → '5'; yer variantları 'None' → '[5]'; formada göstərildiyi illər 'None' → '[2015, 2016, 2017, 2018, 2019, 2020, 2021, 2022]'
✏️ Vesta SW Cross mod 82462 (Universal, 5 qapı/Benzin/1600cc/106hp): yer variantları 'None' → '[5]'; formada göstərildiyi illər 'None' → '[2015, 2016, 2017, 2018, 2019, 2020, 2021, 2022]'
✏️ Vesta SW Cross mod 82463 (Universal, 5 qapı/Benzin/1800cc/122hp): qapı 'None' → '5'; yer variantları 'None' → '[5]'; formada göstərildiyi illər 'None' → '[2015, 2016, 2017, 2018, 2019, 2020, 2021, 2022]'
✏️ Vesta SW Cross I Restaylinq: formada göstərildiyi illər 'None' → '[2015, 2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025, 2026]'
✏️ Vesta SW Cross mod 82466 (Universal, 5 qapı/Benzin/1600cc/113hp): qapı 'None' → '5'; yer variantları 'None' → '[5]'; formada göstərildiyi illər 'None' → '[2015, 2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025, 2026]'
✏️ Vesta SW Cross mod 82467 (Universal, 5 qapı/Benzin/1800cc/122hp): qapı 'None' → '5'; yer variantları 'None' → '[5]'; formada göstərildiyi illər 'None' → '[2015, 2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025, 2026]'
✏️ Vesta SW Cross mod 82465 (Universal, 5 qapı/Benzin/1600cc/106hp): qapı 'None' → '5'; yer variantları 'None' → '[5]'; formada göstərildiyi illər 'None' → '[2015, 2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025, 2026]'
✏️ Vesta SW Cross mod 82468 (Universal, 5 qapı/Benzin/1800cc/122hp): qapı 'None' → '5'; yer variantları 'None' → '[5]'; formada göstərildiyi illər 'None' → '[2015, 2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025, 2026]'
🔁 modifikasiya 25611 JSON-da iki yerdə (Vesta I və Vesta) — birinci saxlanır
🔁 modifikasiya 17167 JSON-da iki yerdə (Vesta I və Vesta) — birinci saxlanır
🔁 modifikasiya 17804 JSON-da iki yerdə (XRAY I və XRAY) — birinci saxlanır
🔁 modifikasiya 25621 JSON-da iki yerdə (XRAY Cross I və XRAY Cross) — birinci saxlanır

