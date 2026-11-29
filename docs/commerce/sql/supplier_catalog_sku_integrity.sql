-- Preserve exact supplier SKU identity across agreement versions and concurrent conversions.
alter table public.supplier_referral_offers add constraint supplier_referral_offer_identity_unique unique(id,supplier_id,sku);
alter table public.supplier_catalog_links add column supplier_id uuid, add column sku text;
update public.supplier_catalog_links l set supplier_id=o.supplier_id,sku=o.sku from public.supplier_referral_offers o where o.id=l.supplier_offer_id;
alter table public.supplier_catalog_links alter column supplier_id set not null, alter column sku set not null,
 add constraint supplier_catalog_supplier_sku_unique unique(supplier_id,sku),
 add constraint supplier_catalog_source_identity_fk foreign key(supplier_offer_id,supplier_id,sku) references public.supplier_referral_offers(id,supplier_id,sku);
create function dealwovo_private.populate_supplier_link_identity() returns trigger language plpgsql security definer set search_path='' as $$
begin
 select o.supplier_id,o.sku into new.supplier_id,new.sku from public.supplier_referral_offers o where o.id=new.supplier_offer_id;
 if not found then raise exception 'Supplier source identity missing'; end if;
 return new;
end; $$;
revoke all on function dealwovo_private.populate_supplier_link_identity() from public,anon,authenticated;
create trigger populate_supplier_link_identity before insert on public.supplier_catalog_links for each row execute function dealwovo_private.populate_supplier_link_identity();
