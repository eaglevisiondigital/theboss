begin;
do $proof$
declare m constant text := 'TEST-merchant-district'; report jsonb;
begin
  if has_function_privilege('authenticated','boss_private.j132_read(text,text)','execute')
    or has_table_privilege('anon','boss_private.j132_entries','insert') then raise exception 'Unexpected grant'; end if;
  perform boss_private.j132_record('district',m,'TEST-S1','TEST-T1','settlement',12500,'2027-01-01');
  perform boss_private.j132_record('other','TEST-merchant-other','TEST-S1','TEST-T1','settlement',9900,'2027-01-01');
  begin
    perform boss_private.j132_record('district','TEST-merchant-other','TEST-C1','TEST-T1','chargeback',2500,'2027-01-02','2027-01-12');
    raise exception 'Wrong merchant accepted';
  exception when sqlstate 'PT403' then null; end;
  begin
    perform boss_private.j132_record('district',m,'TEST-C1','TEST-T2','chargeback',2500,'2027-01-02','2027-01-12');
    raise exception 'Missing sale accepted';
  exception when sqlstate 'PT422' then null; end;
  begin
    perform boss_private.j132_record('district',m,'TEST-C1','TEST-T1','chargeback',12501,'2027-01-02','2027-01-12');
    raise exception 'Excess accepted';
  exception when sqlstate 'PT422' then null; end;
  perform boss_private.j132_record('district',m,'TEST-C1','TEST-T1','chargeback',2500,'2027-01-02','2027-01-12');
  if boss_private.j132_record('district',m,'TEST-C1','TEST-T1','chargeback',2500,'2027-01-02','2027-01-12')
    is distinct from 'replayed' then raise exception 'Duplicate'; end if;
  begin
    perform boss_private.j132_record('district',m,'TEST-C1','TEST-T1','chargeback',2600,'2027-01-02','2027-01-12');
    raise exception 'Conflict accepted';
  exception when sqlstate 'PT409' then null; end;
  report := boss_private.j132_read('district',m);
  if jsonb_array_length(report->'settlements')<>1 or jsonb_array_length(report->'chargebacks')<>1
    or report#>>'{settlements,0,amountCents}' is distinct from '12500'
    or report#>>'{chargebacks,0,amountCents}' is distinct from '2500'
    or report#>>'{chargebacks,0,respondBy}' is distinct from '2027-01-12'
    or boss_private.j132_read('district','TEST-merchant-other') <> '{"settlements":[],"chargebacks":[]}'::jsonb
    or boss_private.j132_read('other','TEST-merchant-other')->'chargebacks'<>'[]'::jsonb
    then raise exception 'Read-back mismatch'; end if;
end $proof$;
select boss_private.j132_read('district','TEST-merchant-district') as district,
       boss_private.j132_read('other','TEST-merchant-other') as other;
rollback;
