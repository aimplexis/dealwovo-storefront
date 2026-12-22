-- REVIEW ONLY: not a migration. Rehearse in isolation against the actual schema.
-- Separate owner authorization required before production application.
-- Existing public RLS, freshness trigger and review views share this function.
-- An unlinked offer must no longer pass simply because no revoked link exists.
create or replace function dealwovo_private.linked_offer_source_active(p_offer uuid) returns boolean
language sql stable security definer set search_path='' as $$
 select count(*)=1 and count(*) filter (
   where c.status='converted' and c.converted_product_id=o.product_id and s.status='authorized'
 )=1
 from public.catalog_feed_candidates c
 join public.catalog_feed_batches b on b.id=c.batch_id
 join public.catalog_feed_sources s on s.id=b.source_id
 join public.catalog_offers o on o.id=c.converted_offer_id
 where c.converted_offer_id=p_offer
$$;
-- CREATE OR REPLACE preserves existing ownership and EXECUTE grants.
-- Validate linked conversion, no link, disabled source, mismatched product,
-- duplicate links, anonymous visibility, direct approval, and revocation.
-- Confirm supplier referral route remains isolated; no public supplier activation.
