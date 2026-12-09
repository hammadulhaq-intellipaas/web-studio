-- Showcase: a review can be published without a website.
--
-- Some clients have no website (yet) but gave a review. Until now the publish check demanded a
-- website link and a screenshot on every published entry. Now the website stays optional, and
-- only an entry WITH a website needs its screenshot. Everything else is unchanged: the owner's
-- agreement, name, title and review are still required before anything goes public.
--
-- Safe to run twice. No redeploy needed afterwards.

alter table showcase_items drop constraint if exists showcase_items_publish_ready;

alter table showcase_items add constraint showcase_items_publish_ready check (
  not published or (
    consent_at is not null
    and owner_name <> ''
    and owner_title <> ''
    and quote <> ''
    and (site_url = '' or screenshot_path is not null)
  )
);
