-- Leisure & attractions, for Roller venues (16 Dec 2026, brief of 15 Dec).
--
-- Run it together with the code that ships the leisure questions, not before: once this row
-- exists the homepage shows the "Leisure & attractions" tile and the leisure band.
--
-- 1. The new industry, split out from Restaurants & hospitality. Its answers are pre-filled
--    for a venue that books through Roller; the page count is not asked, so `pages` sets the
--    base package (Gold), as for most industries. SEO + GEO combo pre-selected (brief).
-- 2. Email marketing picked in the leisure questions recommends the newsletter integration.
-- 3. Copy fixes from the review of the English page: hosting regions instead of provider
--    names, and "no lock-in" under "Included with every website".
-- 4. The ads line says plainly that creatives and the ad budget are scoped separately.
--
-- Several venues or a group stay on Gold, like a single venue (Matt, 17 Dec 2026: "Gold should
-- be standard bundle"), so no package rule for `venues`. That keeps venue quotes under the
-- USD 4,500 the brief promises.
--
-- Not priced yet: the custom booking journey, the park map and the Shopify, accounting,
-- WhatsApp and CRM integrations. The answers are kept on the quote and the questions say
-- these are scoped with the venue.
--
-- Safe to run twice.

-- 1. The industry ------------------------------------------------------------------------

insert into personas (id, label_de, label_en, icon_path, default_answers, preselect_addons, sort) values
('leisure', 'Freizeit & Attraktionen', 'Leisure & attractions',
 'M3 7h18v3a2 2 0 0 0 0 4v3H3v-3a2 2 0 0 0 0-4V7zM14 7v2M14 11v2M14 15v2',
 '{"hasSite":"none","selfbuilt":null,"aiHas":[],"aiMissing":[],"pages":"58","langs":"1","contact":"form","fees":null,"shop":"nein","blog":"nein","assets":"teil","bookingSystem":"roller","bookingMode":"embed","venues":"one","sells":["tickets","parties","giftcards"],"features":["visit","groups","faq"],"connect":[]}',
 '{seogeokombi}', 25)
on conflict (id) do nothing;

-- 2. Email marketing → newsletter integration --------------------------------------------

insert into addon_rules (id, conditions, add_addon_ids, remove_addon_ids, note, active, sort) values
('leisure_connect_email', '[{"key":"connect","values":["email"]}]', '{newsletter}', '{}',
 'Leisure: email marketing picked in "connect to other systems".', true, 300)
on conflict (id) do nothing;

-- 3. Hosting regions and no lock-in --------------------------------------------------------

update bundles
set chips = replace(replace(chips::text,
  '{"de": "Hosting (Vercel/Hetzner DE)", "en": "Hosting (Vercel/Hetzner DE)"}',
  '{"de": "Hosting in den USA, der EU oder Deutschland", "en": "Hosting in the US, EU or Germany"}'),
  '{"de": "Hosting-ready DE/EU", "en": "Hosting-ready DE/EU"}',
  '{"de": "Hosting-ready in den USA, der EU oder Deutschland", "en": "Hosting-ready in the US, EU or Germany"}')::jsonb
where chips::text like '%Vercel/Hetzner%' or chips::text like '%Hosting-ready DE/EU%';

update app_settings
set value = (
  select jsonb_agg(
    case when item->>'en' = 'Servers in DE/EU/US'
      then '{"de": "Server in den USA, der EU oder Deutschland", "en": "Servers in the US, EU or Germany"}'::jsonb
      else item end
    order by ord)
  from jsonb_array_elements(value) with ordinality as t(item, ord)
)
where key = 'trust_items';

update app_settings
set value = value || '[{"de": "Ihre Website, Ihr Code, kein Lock-in", "en": "Your site, your code, no lock-in"}]'::jsonb
where key = 'trust_items'
  and not value @> '[{"en": "Your site, your code, no lock-in"}]'::jsonb;

-- 4. Ads: creatives and budget on top -----------------------------------------------------

update addons
set name_de = 'Google/Meta Ads Management (zzgl. Werbebudget und Creatives)',
    name_en = 'Google/Meta ads management (ad budget and creatives extra)',
    tooltip_de = 'Laufende Kampagnen-Einrichtung und -Optimierung. Creatives und Werbebudget stimmen wir separat mit Ihnen ab; das Budget rechnen Google und Meta direkt mit Ihnen ab.',
    tooltip_en = 'Ongoing campaign setup and optimization. Creatives and the ad budget are scoped separately with you; Google and Meta bill the budget to you directly.'
where id = 'ads';
