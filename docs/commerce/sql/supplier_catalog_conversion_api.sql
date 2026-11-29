-- Expose only the private draft operation through an invoker wrapper.
-- Apply after concurrent conversion acceptance and explicit activation review.
begin;
grant usage on schema dealwovo_private to authenticated;
grant execute on function dealwovo_private.convert_supplier_draft(uuid,uuid,uuid,text,boolean) to authenticated;
create function public.convert_supplier_catalog_draft(p_offer uuid,p_category uuid,p_merchant uuid,p_slug text,p_confirm boolean)
returns uuid language plpgsql security invoker set search_path='' as $$
begin
 if auth.uid() is null or not exists(select 1 from public.catalog_admins where user_id=auth.uid() and role='owner') or p_confirm is distinct from true then
  raise exception 'Owner confirmation required';
 end if;
 return dealwovo_private.convert_supplier_draft(p_offer,p_category,p_merchant,p_slug,p_confirm);
end; $$;
revoke all on function public.convert_supplier_catalog_draft(uuid,uuid,uuid,text,boolean) from public,anon,authenticated;
grant execute on function public.convert_supplier_catalog_draft(uuid,uuid,uuid,text,boolean) to authenticated;
commit;
