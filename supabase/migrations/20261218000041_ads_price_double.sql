-- Google/Meta ads management: monthly price doubled, 390 -> 780 EUR (18 Dec 2026, team
-- decision passed on by Fizra). Prices are stored in EUR; the English page converts to USD.
-- The landing reads the catalog from a one-minute cache, so the new price shows within a minute.

update addons
set price_now = 780
where id = 'ads' and price_now = 390;

-- Check: should return one row with price_now 780.
select id, name_en, billing, price_now from addons where id = 'ads';
