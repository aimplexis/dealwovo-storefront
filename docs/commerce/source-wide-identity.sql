-- Staged only. Apply transactionally after isolated acceptance and owner approval.
-- Fail instead of auto-merging any historical ambiguous active identities.
begin;
lock table public.catalog_feed_batches,public.catalog_feed_candidates in share row exclusive mode;
alter table public.catalog_feed_candidates add column source_id uuid;
update public.catalog_feed_candidates c set source_id=b.source_id from public.catalog_feed_batches b where b.id=c.batch_id;
alter table public.catalog_feed_candidates alter column source_id set not null;
alter table public.catalog_feed_batches add constraint feed_batch_source_identity unique(id,source_id);
alter table public.catalog_feed_candidates add constraint feed_candidate_batch_source_fk foreign key(batch_id,source_id) references public.catalog_feed_batches(id,source_id) on delete cascade;
create unique index feed_candidate_active_source_identity on public.catalog_feed_candidates(source_id,external_product_id) where status in ('staged','converted');
create function dealwovo_private.bind_feed_candidate_source() returns trigger
language plpgsql security definer set search_path='' as $$
begin
 if tg_op='UPDATE' then
  if new.batch_id is distinct from old.batch_id or new.source_id is distinct from old.source_id or new.external_product_id is distinct from old.external_product_id then raise exception 'Feed identity cannot be changed';end if;
 else
  select b.source_id into strict new.source_id from public.catalog_feed_batches b where b.id=new.batch_id;
 end if;
 return new;
end;$$;
revoke all on function dealwovo_private.bind_feed_candidate_source() from public,anon,authenticated;
create trigger feed_candidate_source_identity before insert or update on public.catalog_feed_candidates for each row execute function dealwovo_private.bind_feed_candidate_source();
-- Supporting lookup and stable admin sort indexes; no permission changes.
create index feed_candidates_source_lookup on public.catalog_feed_candidates(source_id,external_product_id);
create index catalog_products_admin_order on public.catalog_products(created_at desc,id);
create index catalog_offers_admin_order on public.catalog_offers(created_at desc,id);
notify pgrst,'reload schema';
commit;
