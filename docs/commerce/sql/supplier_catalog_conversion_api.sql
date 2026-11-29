-- Database-side hold, including direct calls to the private function.
create table dealwovo_private.supplier_conversion_activation(singleton boolean primary key default true check(singleton),enabled boolean not null default false);
alter table dealwovo_private.supplier_conversion_activation enable row level security;
revoke all on dealwovo_private.supplier_conversion_activation from public,anon,authenticated;
insert into dealwovo_private.supplier_conversion_activation(singleton,enabled) values(true,false);
create or replace function dealwovo_private.convert_supplier_draft(p_offer uuid,p_category uuid,p_merchant uuid,p_slug text,p_confirm boolean)
returns uuid language plpgsql security definer set search_path='' as $$
declare o public.supplier_referral_offers%rowtype; a public.supplier_referral_agreements%rowtype; r public.retail_supplier_reviews%rowtype; product uuid; offer uuid; actor uuid:=auth.uid();
begin
 if actor is null or not exists(select 1 from public.catalog_admins where user_id=actor and role='owner') or p_confirm is distinct from true then raise exception 'Owner confirmation required'; end if;
 if not exists(select 1 from dealwovo_private.supplier_conversion_activation where singleton and enabled) then raise exception 'Supplier conversion held'; end if;
 select * into o from public.supplier_referral_offers where id=p_offer;
 if not found then raise exception 'Unknown supplier offer'; end if;
 -- Serialize conversion for a supplier, including repeated observations of a SKU.
 perform 1 from public.retail_suppliers where id=o.supplier_id for update;
 select * into a from public.supplier_referral_agreements where id=o.agreement_id and supplier_id=o.supplier_id;
 if not found or a.effective_at>now() or a.expires_at<=now() or not (a.listing_rights and a.referral_rights and a.seller_checkout and a.seller_fulfillment and a.seller_returns) or exists(select 1 from public.supplier_referral_suspensions where agreement_id=a.id) then raise exception 'Agreement held'; end if;
 select * into r from public.retail_supplier_reviews where supplier_id=o.supplier_id order by reviewed_at desc,id desc limit 1;
 if not found or r.decision<>'qualified' or r.asset_light_confirmed is distinct from true or r.reviewed_at>now() or r.reviewed_at<now()-interval '90 days' then raise exception 'Qualification held'; end if;
 if not o.available or not o.safety_verified or o.observed_at>now() or o.observed_at<now()-interval '24 hours' or exists(select 1 from public.supplier_referral_offers n where n.agreement_id=o.agreement_id and n.sku=o.sku and n.observed_at>o.observed_at) then raise exception 'Offer evidence held'; end if;
 if a.approved_host !~ '^[a-z0-9-]+([.][a-z0-9-]+)+$' or a.approved_host ~ '(^[0-9.]+$|[.](localhost|local|internal|test|invalid|example|onion)$)' or left(o.purchase_url,length(a.approved_host)+9)<>'https://'||a.approved_host||'/' or length(o.purchase_url)<=length(a.approved_host)+9 or position('#' in o.purchase_url)>0 or position(chr(92) in o.purchase_url)>0 or o.purchase_url ~ '[[:space:][:cntrl:]]' then raise exception 'Seller destination held'; end if;
 if exists(select 1 from public.supplier_catalog_links l join public.supplier_referral_offers prior on prior.id=l.supplier_offer_id where prior.supplier_id=o.supplier_id and prior.sku=o.sku) then raise exception 'Supplier SKU already linked'; end if;
 if p_slug is null or length(p_slug)>150 or p_slug !~ '^[a-z0-9]+(-[a-z0-9]+)*$' then raise exception 'Invalid slug'; end if;
 -- Merchant identity must be explicitly selected and match the approved seller host.
 if not exists(select 1 from public.catalog_merchants m where m.id=p_merchant and m.status in ('draft','approved') and (m.website_url='https://'||a.approved_host or m.website_url='https://'||a.approved_host||'/')) then raise exception 'Merchant identity held'; end if;
 insert into public.catalog_products(category_id,slug,title,description,status) values(p_category,p_slug,o.title,'','draft') returning id into product;
 insert into public.catalog_offers(product_id,merchant_id,affiliate_url,price_cents,currency,status) values(product,p_merchant,o.purchase_url,o.price_cents,o.currency,'draft') returning id into offer;
 insert into public.supplier_catalog_links(supplier_offer_id,catalog_offer_id,created_by) values(o.id,offer,actor);
 return offer;
end; $$;

revoke all on function dealwovo_private.convert_supplier_draft(uuid,uuid,uuid,text,boolean) from public,anon,authenticated;
grant execute on function dealwovo_private.convert_supplier_draft(uuid,uuid,uuid,text,boolean) to authenticated;
create function public.convert_supplier_catalog_draft(p_offer uuid,p_category uuid,p_merchant uuid,p_slug text,p_confirm boolean)
returns uuid language plpgsql security invoker set search_path='' as $$
begin
 if auth.uid() is null or not exists(select 1 from public.catalog_admins where user_id=auth.uid() and role='owner') or p_confirm is distinct from true then raise exception 'Owner confirmation required'; end if;
 return dealwovo_private.convert_supplier_draft(p_offer,p_category,p_merchant,p_slug,p_confirm);
end; $$;
revoke all on function public.convert_supplier_catalog_draft(uuid,uuid,uuid,text,boolean) from public,anon,authenticated;
grant execute on function public.convert_supplier_catalog_draft(uuid,uuid,uuid,text,boolean) to authenticated;
