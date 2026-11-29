-- Private draft linkage only. No supplier offer may be approved in this phase.
create table public.supplier_catalog_links (
 supplier_offer_id uuid primary key references public.supplier_referral_offers(id),
 catalog_offer_id uuid not null unique references public.catalog_offers(id),
 created_at timestamptz not null default now(),
 created_by uuid not null default auth.uid()
);
alter table public.supplier_catalog_links enable row level security;
revoke all on public.supplier_catalog_links from public,anon,authenticated;
grant select on public.supplier_catalog_links to authenticated;
create policy owner_read on public.supplier_catalog_links for select to authenticated using (exists(select 1 from public.catalog_admins a where a.user_id=(select auth.uid()) and a.role='owner'));
-- Link creation is deliberately reserved for a future atomic owner-checked draft conversion.
-- A private trigger can see links even when an editor cannot read them.
create function dealwovo_private.guard_supplier_catalog_offer() returns trigger
language plpgsql security definer set search_path='' as $$
begin
 if exists(select 1 from public.supplier_catalog_links l where l.catalog_offer_id=old.id) then
  if new.status='approved' or new.id is distinct from old.id or new.product_id is distinct from old.product_id or new.merchant_id is distinct from old.merchant_id or new.affiliate_url is distinct from old.affiliate_url or new.price_cents is distinct from old.price_cents or new.currency is distinct from old.currency then
   raise exception 'Supplier-linked offers are held; use the dedicated supplier workflow';
  end if;
 end if;
 return new;
end; $$;
revoke all on function dealwovo_private.guard_supplier_catalog_offer() from public,anon,authenticated;
create trigger guard_supplier_catalog_offer before update on public.catalog_offers for each row execute function dealwovo_private.guard_supplier_catalog_offer();
create function dealwovo_private.guard_supplier_catalog_link() returns trigger
language plpgsql security definer set search_path='' as $$
declare c public.catalog_offers%rowtype; o public.supplier_referral_offers%rowtype;
begin
 select * into c from public.catalog_offers where id=new.catalog_offer_id for update;
 select * into o from public.supplier_referral_offers where id=new.supplier_offer_id;
 if c.id is null or o.id is null or c.status<>'draft' or c.affiliate_url<>o.purchase_url or c.price_cents is distinct from o.price_cents::bigint or c.currency<>o.currency then
  raise exception 'Supplier linkage requires a matching private draft';
 end if;
 return new;
end; $$;
revoke all on function dealwovo_private.guard_supplier_catalog_link() from public,anon,authenticated;
create trigger guard_supplier_catalog_link before insert on public.supplier_catalog_links for each row execute function dealwovo_private.guard_supplier_catalog_link();
