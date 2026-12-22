do $$begin
 begin
  insert into public.catalog_feed_candidates(batch_id,external_product_id) values('00000000-0000-0000-0000-000000000011','fixture-10000');
  raise exception 'Duplicate accepted';
 exception when unique_violation then null;end;
 insert into public.catalog_feed_candidates(batch_id,external_product_id) values('00000000-0000-0000-0000-000000000012','fixture-10000');
 update public.catalog_feed_candidates set status='converted' where external_product_id='fixture-1';
 begin
  insert into public.catalog_feed_candidates(batch_id,external_product_id) values('00000000-0000-0000-0000-000000000011','fixture-1');
  raise exception 'Converted duplicate accepted';
 exception when unique_violation then null;end;
 update public.catalog_feed_candidates set status='rejected' where external_product_id='fixture-2';
 insert into public.catalog_feed_candidates(batch_id,external_product_id) values('00000000-0000-0000-0000-000000000011','fixture-2');
 if (select count(*) from public.catalog_offers where status='approved' and verified_at<=now() and expires_at>now())<>10000 then raise exception 'Freshness count incorrect';end if;
end$$;
analyze public.catalog_products;
analyze public.catalog_offers;
analyze public.catalog_feed_candidates;
analyze public.marketing_commission_entries;
explain (analyze,buffers) select id from public.catalog_products order by created_at desc,id limit 50 offset 9950;
explain (analyze,buffers) select id from public.catalog_feed_candidates where source_id='00000000-0000-0000-0000-000000000100' and external_product_id='fixture-10000' and status in ('staged','converted');
set role authenticated;
select set_config('fixture.uid','00000000-0000-0000-0000-000000000001',false);
do $$declare r jsonb;begin
 r:=public.monthly_finance_scale((now() at time zone 'UTC')::date);
 if jsonb_array_length(r)<>12 or r->11->>'paid'<>'1000000' or r->11->>'pending'<>'0' or r->11->>'transactions'<>'10000' or r->11->>'expenses'<>'125' then raise exception 'Financial totals incorrect: %',r;end if;
end$$;
explain (analyze,buffers) select public.monthly_finance_scale((now() at time zone 'UTC')::date);
select set_config('fixture.uid','00000000-0000-0000-0000-000000000002',false);
do $$begin
 begin
  perform public.monthly_finance_scale((now() at time zone 'UTC')::date);
  raise exception 'Non-owner access accepted';
 exception when insufficient_privilege then null;end;
end$$;
reset role;
