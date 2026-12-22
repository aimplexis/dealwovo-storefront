-- Disposable PostgreSQL only. No production records or affiliate rights.
begin;
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);
do $$declare s uuid; c uuid; m uuid; p uuid; o uuid; manual uuid; f uuid; other_p uuid;
begin
 insert into public.catalog_feed_sources(name,provider,status,created_by) values('Security fixture source','manual_csv','draft',auth.uid()) returning id into s;
 update public.catalog_feed_sources set status='authorized',authorization_note='Synthetic isolated permission test only',authorized_by=auth.uid(),authorized_at=now() where id=s;
 perform public.stage_catalog_feed(s,'[{"external_product_id":"security-fixture","title":"Security fixture item","affiliate_url":"https://retailer.example.com/security","price_cents":1000,"currency":"USD"}]'::jsonb);
 insert into public.catalog_categories(name,slug,status) values('Security fixture department','security-fixture-department','published') returning id into c;
 insert into public.catalog_merchants(name,status) values('Security fixture retailer','approved') returning id into m;
 select fc.id into f from public.catalog_feed_candidates fc join public.catalog_feed_batches b on b.id=fc.batch_id where b.source_id=s;
 select product_id,offer_id into p,o from public.dealwovo_convert_feed_candidate(f,c,m,'security-fixture-product');
 update public.catalog_products set status='published' where id=p;
 insert into public.catalog_products(category_id,slug,title,status) values(c,'security-other-product','Other fixture product','published') returning id into other_p;
 insert into public.catalog_offers(product_id,merchant_id,affiliate_url,price_cents) values(other_p,m,'https://retailer.example.com/manual',1000) returning id into manual;
 begin
  update public.catalog_offers set status='approved',verified_at=now()-interval '1 minute',expires_at=now()+interval '1 day' where id=manual;
  raise exception 'Unlinked owner approval allowed';
 exception when check_violation then null;end;
 begin
  insert into public.catalog_offers(product_id,merchant_id,affiliate_url,status,verified_at,expires_at) values(other_p,m,'https://retailer.example.com/manual-insert','approved',now()-interval '1 minute',now()+interval '1 day');
  raise exception 'Unlinked direct insert allowed';
 exception when check_violation then null;end;
 update public.catalog_offers set status='approved',verified_at=now()-interval '1 minute',expires_at=now()+interval '1 day' where id=o;
 perform set_config('security.offer',o::text,true);perform set_config('security.manual',manual::text,true);perform set_config('security.candidate',f::text,true);perform set_config('security.other',other_p::text,true);perform set_config('security.source',s::text,true);
 raise notice 'PASS unlinked owner update and insert blocked; genuine fixture linkage accepted';
end$$;
reset role;
set local role anon;
select set_config('request.jwt.claim.sub','',true);
do $$begin
 if not exists(select 1 from public.catalog_offers where id=current_setting('security.offer')::uuid) then raise exception 'Linked offer hidden';end if;
 if exists(select 1 from public.catalog_offers where id=current_setting('security.manual')::uuid) then raise exception 'Unlinked offer visible';end if;
 raise notice 'PASS anonymous visibility preserves authorized linked offer and hides manual draft';
end$$;
reset role;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);
-- Privileged synthetic corruption to exercise defense in depth; no real writes.
update public.catalog_feed_candidates set converted_product_id=current_setting('security.other')::uuid where id=current_setting('security.candidate')::uuid;
do $$begin
 if dealwovo_private.linked_offer_source_active(current_setting('security.offer')::uuid) then raise exception 'Mismatched product accepted';end if;
 raise notice 'PASS mismatched converted identity rejected';
end$$;
update public.catalog_feed_candidates set converted_product_id=(select product_id from public.catalog_offers where id=current_setting('security.offer')::uuid) where id=current_setting('security.candidate')::uuid;
insert into public.catalog_feed_candidates(batch_id,external_product_id,title,affiliate_url,status,converted_product_id,converted_offer_id)
 select batch_id,'security-duplicate-link',title,affiliate_url,'converted',converted_product_id,converted_offer_id from public.catalog_feed_candidates where id=current_setting('security.candidate')::uuid;
do $$begin
 if dealwovo_private.linked_offer_source_active(current_setting('security.offer')::uuid) then raise exception 'Duplicate linkage accepted';end if;
 raise notice 'PASS ambiguous duplicate link rejected';
end$$;
delete from public.catalog_feed_candidates where external_product_id='security-duplicate-link';
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002',true);
do $$begin
 begin
  update public.catalog_offers set status='approved',verified_at=now()-interval '1 minute',expires_at=now()+interval '1 day' where id=current_setting('security.manual')::uuid;
  raise exception 'Unlinked editor approval allowed';
 exception when check_violation then null;end;
 raise notice 'PASS editor cannot bypass source gate';
end$$;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);
update public.catalog_feed_sources set status='disabled' where id=current_setting('security.source')::uuid;
reset role;
set local role anon;
select set_config('request.jwt.claim.sub','',true);
do $$begin
 if exists(select 1 from public.catalog_offers where id=current_setting('security.offer')::uuid) then raise exception 'Revoked source offer visible';end if;
 raise notice 'PASS revoked source hidden';
end$$;
reset role;
rollback;
