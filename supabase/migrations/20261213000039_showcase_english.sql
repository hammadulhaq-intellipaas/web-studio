-- Showcase: an English version of each review and title (13 Dec 2026).
--
-- The English homepage shows the review in English, with a toggle to read the client's
-- original German words. Both columns are optional: an entry without a translation shows
-- the original on the English page too, as before.
--
-- (The first showcase migration had a quote_en column; 027 folded it into `quote`. This adds
-- the translation back as a second field next to the original.)
--
-- Safe to run twice. The site works before it is run: it simply shows the German review.

alter table showcase_items
  add column if not exists quote_en text not null default '',
  add column if not exists owner_title_en text not null default '';
