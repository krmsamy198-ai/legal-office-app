-- منع تكرار رقم إيصال القبض: لو وصل رقم مستعمل في دفعة أخرى يُعطى التالي المتاح.
create or replace function public.kb_unique_rno() returns trigger
language plpgsql set search_path = public, pg_temp as $$
declare y text := new.data->>'ryr'; n int;
begin
  if coalesce(new.data->>'rno','') = '' or coalesce(y,'') = '' then return new; end if;
  perform pg_advisory_xact_lock(hashtext('kb_rno:' || new.office_id::text || ':' || y));
  -- الدفعة محفوظة بنفس الرقم من قبل: لا يتغير رقم إيصال سبق إصداره
  if exists (select 1 from payments where id = new.id and data->>'rno' = new.data->>'rno') then return new; end if;
  if not exists (select 1 from payments where office_id = new.office_id and id <> new.id and data->>'rno' = new.data->>'rno') then return new; end if;
  select coalesce(max((data->>'rseq')::int), 0) + 1 into n
    from payments where office_id = new.office_id and id <> new.id and data->>'ryr' = y;
  new.data := new.data || jsonb_build_object('rseq', n, 'rno', y || '/' || lpad(n::text, greatest(4, length(n::text)), '0'));
  return new;
end $$;
drop trigger if exists kb_unique_rno on public.payments;
create trigger kb_unique_rno before insert or update on public.payments
  for each row execute function public.kb_unique_rno();
