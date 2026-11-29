-- Private staging only. No public purchase authorization or customer payment processing.
begin;
create table public.supplier_referral_agreements (
 id uuid primary key default gen_random_uuid(),
 supplier_id uuid not null references public.retail_suppliers(id),
 agreement_reference text not null check(char_length(btrim(agreement_reference)) between 3 and 500),
 effective_at timestamptz not null,
 expires_at timestamptz not null check(expires_at>effective_at),
 listing_rights boolean not null,
 referral_rights boolean not null,
 seller_checkout boolean not null,
 seller_fulfillment boolean not null,
 seller_returns boolean not null,
 approved_host text not null check(char_length(approved_host)<=253 and approved_host ~ '^[a-z0-9-]+([.][a-z0-9-]+)+$'),
 commission_kind text not null check(commission_kind in ('percentage','fixed')),
 commission_value integer not null check((commission_kind='percentage' and commission_value between 1 and 10000) or (commission_kind='fixed' and commission_value between 1 and 100000000)),
 qualifying_terms text not null check(char_length(btrim(qualifying_terms)) between 3 and 3000),
 created_at timestamptz not null default now(),
 created_by uuid not null default auth.uid(),
 unique(supplier_id,agreement_reference),
 unique(id,supplier_id)
);
create table public.supplier_referral_offers (
 id uuid primary key default gen_random_uuid(),
 supplier_id uuid not null,
 agreement_id uuid not null,
 sku text not null check(char_length(btrim(sku)) between 1 and 120),
 title text not null check(char_length(btrim(title)) between 3 and 180),
 purchase_url text not null check(char_length(purchase_url)<=4096 and purchase_url ~ '^https://[^[:space:]]+$'),
 price_cents integer not null check(price_cents between 1 and 100000000),
 shipping_cents integer check(shipping_cents between 0 and 100000000),
 currency text not null default 'USD' check(currency='USD'),
 available boolean not null,
 safety_verified boolean not null default false,
 source_reference text not null check(char_length(btrim(source_reference)) between 3 and 500),
 observed_at timestamptz not null check(observed_at<=now()),
 created_at timestamptz not null default now(),
 created_by uuid not null default auth.uid(),
 foreign key(agreement_id,supplier_id) references public.supplier_referral_agreements(id,supplier_id),
 unique(agreement_id,sku,observed_at)
);
-- A suspension permanently closes this agreement version; renewal requires new evidence.
create table public.supplier_referral_suspensions (
 agreement_id uuid primary key references public.supplier_referral_agreements(id),
 reason text not null check(char_length(btrim(reason)) between 3 and 1000),
 created_at timestamptz not null default now(),
 created_by uuid not null default auth.uid()
);
alter table public.supplier_referral_agreements enable row level security;
alter table public.supplier_referral_offers enable row level security;
alter table public.supplier_referral_suspensions enable row level security;
revoke all on public.supplier_referral_agreements,public.supplier_referral_offers,public.supplier_referral_suspensions from public,anon,authenticated;
grant select on public.supplier_referral_agreements,public.supplier_referral_offers,public.supplier_referral_suspensions to authenticated;
grant insert(supplier_id,agreement_reference,effective_at,expires_at,listing_rights,referral_rights,seller_checkout,seller_fulfillment,seller_returns,approved_host,commission_kind,commission_value,qualifying_terms) on public.supplier_referral_agreements to authenticated;
grant insert(supplier_id,agreement_id,sku,title,purchase_url,price_cents,shipping_cents,available,safety_verified,source_reference,observed_at) on public.supplier_referral_offers to authenticated;
grant insert(agreement_id,reason) on public.supplier_referral_suspensions to authenticated;
do $$
declare t text;
begin
 foreach t in array array['supplier_referral_agreements','supplier_referral_offers','supplier_referral_suspensions'] loop
 execute format('create policy owner_read on public.%I for select to authenticated using (exists(select 1 from public.catalog_admins a where a.user_id=(select auth.uid()) and a.role=''owner''))',t);
 execute format('create policy owner_append on public.%I for insert to authenticated with check (created_by=(select auth.uid()) and exists(select 1 from public.catalog_admins a where a.user_id=(select auth.uid()) and a.role=''owner''))',t);
 end loop;
end $$;
create view public.supplier_referral_current_offers with (security_invoker=true) as
select distinct on (o.agreement_id,o.sku) o.*,a.approved_host,a.commission_kind,a.commission_value,
 (a.effective_at<=now() and a.expires_at>now() and a.listing_rights and a.referral_rights and a.seller_checkout and a.seller_fulfillment and a.seller_returns and s.agreement_id is null) as agreement_current,
 false as publication_allowed
from public.supplier_referral_offers o
join public.supplier_referral_agreements a on a.id=o.agreement_id and a.supplier_id=o.supplier_id
left join public.supplier_referral_suspensions s on s.agreement_id=a.id
order by o.agreement_id,o.sku,o.observed_at desc;
revoke all on public.supplier_referral_current_offers from public,anon,authenticated;
grant select on public.supplier_referral_current_offers to authenticated;
commit;
