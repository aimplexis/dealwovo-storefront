-- All rows are synthetic and isolated. Exercise actual application roles and historical policies.
insert into auth.users(id) values('00000000-0000-4000-8000-000000000001'),('00000000-0000-4000-8000-000000000002'),('00000000-0000-4000-8000-000000000003');
insert into public.catalog_admins(user_id,role) values('00000000-0000-4000-8000-000000000001','owner'),('00000000-0000-4000-8000-000000000002','editor');
set role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',false);
do $$declare s uuid; p uuid; o uuid; c uuid; m uuid; f uuid; n integer; r jsonb;
 rows jsonb:='[{"external_product_id":"fixture-001","title":"Fixture product","affiliate_url":"https://retailer.example.com/item","price_cents":2999,"currency":"USD"}]';
begin
 insert into public.catalog_feed_sources(name,provider,status,created_by) values('Fixture authorized source','manual_csv','draft',auth.uid()) returning id into s;
 update public.catalog_feed_sources set status='authorized',authorization_note='Synthetic permission evidence for isolated test only',authorized_by=auth.uid(),authorized_at=now() where id=s;
 n:=public.stage_catalog_feed(s,rows);if n<>1 then raise exception 'Stage failed';end if;
 begin perform public.stage_catalog_feed(s,rows);raise exception 'Replay accepted';exception when unique_violation then null;end;
 if (select count(*) from public.catalog_feed_batches where source_id=s)<>1 then raise exception 'Partial batch remained';end if;
 insert into public.catalog_categories(name,slug,status) values('Fixture department','fixture-department','published') returning id into c;
 insert into public.catalog_merchants(name,status) values('Fixture retailer','approved') returning id into m;
 select id into f from public.catalog_feed_candidates where source_id=s;
 select product_id,offer_id into p,o from public.dealwovo_convert_feed_candidate(f,c,m,'fixture-rehearsal-product');
 if (select status from public.catalog_products where id=p)<>'draft' or (select status from public.catalog_offers where id=o)<>'draft' then raise exception 'Conversion published data';end if;
 begin perform public.stage_catalog_feed(s,rows);raise exception 'Converted replay accepted';exception when unique_violation then null;end;
 update public.catalog_products set status='published' where id=p;
 update public.catalog_offers set status='approved',verified_at=now()-interval '1 hour',expires_at=now()+interval '1 day' where id=o;
 perform set_config('fixture.offer',o::text,false);perform set_config('fixture.source',s::text,false);
 insert into public.marketing_commission_entries(source_id,transaction_ref,statement_ref,transaction_on,statement_on,status,commission_cents)
 select s,'fixture-txn-'||i,'statement-1',current_date,current_date,'pending',100 from generate_series(1,10000) i;
 insert into public.marketing_commission_entries(source_id,transaction_ref,statement_ref,transaction_on,statement_on,status,commission_cents)
 select s,'fixture-txn-'||i,'statement-2',current_date,current_date,'paid',100 from generate_series(1,10000) i;
 insert into public.commerce_expenses(expense_on,category,amount_cents,reference,note) values(current_date,'other',200,'fixture-receipt','Synthetic isolated receipt only');
 perform public.revise_commerce_expense((select id from public.commerce_expenses where reference='fixture-receipt'),0,125,null,'unknown','Synthetic correction only for isolated test');
 r:=public.monthly_finance_scale((now() at time zone 'UTC')::date);
 if r->11->>'paid'<>'1000000' or r->11->>'pending'<>'0' or r->11->>'transactions'<>'10000' or r->11->>'expenses'<>'125' then raise exception 'Financial reconciliation mismatch: %',r;end if;
end$$;
reset role;
set role anon;
select set_config('request.jwt.claim.sub','',false);
do $$begin
 if (select count(*) from public.catalog_offers where id=current_setting('fixture.offer')::uuid)<>1 then raise exception 'Current approved offer hidden';end if;
 begin perform public.monthly_finance_scale((now() at time zone 'UTC')::date);raise exception 'Anonymous finance allowed';exception when insufficient_privilege then null;end;
 begin perform count(*) from public.catalog_feed_candidates;raise exception 'Anonymous candidates allowed';exception when insufficient_privilege then null;end;
end$$;
reset role;
set role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002',false);
do $$begin
 begin perform public.monthly_finance_scale((now() at time zone 'UTC')::date);raise exception 'Editor finance allowed';exception when insufficient_privilege then null;end;
 if (select count(*) from public.marketing_commission_entries)<>0 then raise exception 'Editor ledger visible';end if;
end$$;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000003',false);
do $$begin
 if (select count(*) from public.catalog_feed_candidates)<>0 then raise exception 'Visitor candidate visible';end if;
 begin perform public.monthly_finance_scale((now() at time zone 'UTC')::date);raise exception 'Visitor finance allowed';exception when insufficient_privilege then null;end;
end$$;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',false);
update public.catalog_feed_sources set status='disabled' where id=current_setting('fixture.source')::uuid;
reset role;
set role anon;
select set_config('request.jwt.claim.sub','',false);
do $$begin if exists(select 1 from public.catalog_offers where id=current_setting('fixture.offer')::uuid) then raise exception 'Revoked offer still visible';end if;end$$;
reset role;
