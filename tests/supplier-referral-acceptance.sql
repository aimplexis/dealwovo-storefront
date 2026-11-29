-- Disposable database acceptance only. Fixtures never represent actual partners.
begin;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);
insert into public.retail_suppliers(id,legal_name,kind,website,country,contact_email,method,categories) values
('00000000-0000-4000-8000-000000000041','Referral Fixture','manufacturer','https://example.com','US','fixture@example.com','csv','Home'),
('00000000-0000-4000-8000-000000000042','Other Fixture','brand','https://example.org','US','fixture@example.org','csv','Home');
set local role authenticated;
insert into public.supplier_referral_agreements(supplier_id,agreement_reference,effective_at,expires_at,listing_rights,referral_rights,seller_checkout,seller_fulfillment,seller_returns,approved_host,commission_kind,commission_value,qualifying_terms)
values ('00000000-0000-4000-8000-000000000041','fixture-agreement',now()-interval '1 day',now()+interval '1 day',true,true,true,true,true,'example.com','percentage',800,'fixture qualifying sales');
do $$
declare a uuid;
begin
 select id into strict a from public.supplier_referral_agreements where agreement_reference='fixture-agreement';
 insert into public.supplier_referral_offers(supplier_id,agreement_id,sku,title,purchase_url,price_cents,available,safety_verified,source_reference,observed_at)
 values ('00000000-0000-4000-8000-000000000041',a,'FIX-REF','Fixture item','https://example.com/product',10000,true,true,'fixture offer',now()-interval '2 hours'),
 ('00000000-0000-4000-8000-000000000041',a,'FIX-REF','Fixture item','https://example.com/product',9000,false,true,'fixture refresh',now()-interval '1 hour');
 if not exists(select 1 from public.supplier_referral_current_offers where agreement_id=a and agreement_current and not publication_allowed and price_cents=9000 and not available) then raise exception 'Latest offer or publication hold failed'; end if;
 begin
 insert into public.supplier_referral_offers(supplier_id,agreement_id,sku,title,purchase_url,price_cents,available,source_reference,observed_at)
 values ('00000000-0000-4000-8000-000000000042',a,'FIX-REF','Wrong supplier','https://example.org/product',100,true,'fixture',now());
 raise exception 'Cross-supplier offer accepted'; exception when foreign_key_violation then null; end;
 begin
 insert into public.supplier_referral_agreements(supplier_id,agreement_reference,effective_at,expires_at,listing_rights,referral_rights,seller_checkout,seller_fulfillment,seller_returns,approved_host,commission_kind,commission_value,qualifying_terms)
 values ('00000000-0000-4000-8000-000000000041','invalid',now(),now()+interval '1 day',true,true,true,true,true,'example.com','percentage',10001,'fixture terms');
 raise exception 'Invalid commission accepted'; exception when check_violation then null; end;
 begin
 update public.supplier_referral_agreements set commission_value=100 where id=a;
 raise exception 'Agreement mutation accepted'; exception when insufficient_privilege then null; end;
 insert into public.supplier_referral_suspensions(agreement_id,reason) values(a,'fixture suspension');
 if exists(select 1 from public.supplier_referral_current_offers where agreement_id=a and agreement_current) then raise exception 'Suspension ignored'; end if;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002',true);
do $$ begin
 if exists(select 1 from public.supplier_referral_agreements) or exists(select 1 from public.supplier_referral_current_offers) or exists(select 1 from public.supplier_referral_suspensions) then raise exception 'Editor accessed private records'; end if;
 begin
 insert into public.supplier_referral_agreements(supplier_id,agreement_reference,effective_at,expires_at,listing_rights,referral_rights,seller_checkout,seller_fulfillment,seller_returns,approved_host,commission_kind,commission_value,qualifying_terms)
 values ('00000000-0000-4000-8000-000000000041','editor',now(),now()+interval '1 day',true,true,true,true,true,'example.com','fixed',100,'fixture terms');
 raise exception 'Editor write accepted'; exception when insufficient_privilege then null; end;
end $$;
reset role;
set local role anon;
do $$ begin
 begin perform 1 from public.supplier_referral_current_offers; raise exception 'Anonymous view access accepted'; exception when insufficient_privilege then null; end;
end $$;
reset role;
rollback;
