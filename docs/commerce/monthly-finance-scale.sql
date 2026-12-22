-- Staged reporting-only function, no ledger writes. Execute only after isolated acceptance.
create function public.monthly_finance_scale(p_today date) returns jsonb
language plpgsql stable security invoker set search_path='' as $$
declare result jsonb; first_day date;
begin
 if auth.uid() is null or not exists(select 1 from public.catalog_admins where user_id=auth.uid() and role='owner') then raise exception 'Owner required' using errcode='42501';end if;
 if p_today is null or p_today<>(now() at time zone 'UTC')::date then raise exception 'Invalid reporting date';end if;
 first_day:=(date_trunc('month',p_today::timestamp)-interval '11 months')::date;
 with months as (select x::date as month from generate_series(first_day::timestamp,p_today::timestamp,interval '1 month') x),
 latest as (select distinct on(source_id,transaction_ref) transaction_on,status,commission_cents from public.marketing_commission_entries where transaction_on between first_day and p_today order by source_id,transaction_ref,revision desc),
 income as (select date_trunc('month',transaction_on::timestamp)::date as month,count(*) as transactions,count(*) filter(where status='reversed') as reversed,coalesce(sum(commission_cents) filter(where status='pending'),0) as pending,coalesce(sum(commission_cents) filter(where status='approved'),0) as approved,coalesce(sum(commission_cents) filter(where status='paid'),0) as paid from latest group by 1),
 costs as (select date_trunc('month',e.expense_on::timestamp)::date as month,count(*) as receipts,sum(coalesce(r.amount_cents,e.amount_cents)) as expenses from public.commerce_expenses e left join lateral(select amount_cents from public.commerce_expense_reviews where expense_id=e.id order by id desc limit 1) r on true where e.expense_on between first_day and p_today group by 1)
 select jsonb_agg(jsonb_build_object('month',to_char(m.month,'YYYY-MM'),'pending',coalesce(i.pending,0)::text,'approved',coalesce(i.approved,0)::text,'paid',coalesce(i.paid,0)::text,'expenses',coalesce(c.expenses,0)::text,'transactions',coalesce(i.transactions,0),'receipts',coalesce(c.receipts,0),'reversed',coalesce(i.reversed,0)) order by m.month) into result from months m left join income i using(month) left join costs c using(month);
 return result;
end;$$;
revoke all on function public.monthly_finance_scale(date) from public,anon,authenticated;
grant execute on function public.monthly_finance_scale(date) to authenticated;
notify pgrst,'reload schema';
