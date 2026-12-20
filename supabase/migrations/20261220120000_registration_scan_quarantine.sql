-- Review only. No scanner account, worker grant, API or historical clearance.
-- A future approved worker must independently read and attest the immutable
-- object before recording its result. An upload digest alone proves nothing.
create table boss_private.registration_file_scans (
  object_name text primary key references public.document_upload_intents(object_name),
  document_id uuid not null references public.registration_documents(id),
  sha256 text not null check (sha256 ~ '^[a-f0-9]{64}$'),
  verdict text not null check (verdict in ('clean', 'blocked')),
  scanned_at timestamptz not null default clock_timestamp()
);
create index registration_file_scans_document_idx on boss_private.registration_file_scans (document_id);
alter table boss_private.registration_file_scans enable row level security;
revoke all on boss_private.registration_file_scans from public, anon, authenticated, service_role, boss_payment_worker;

-- A caller who bypasses the app and invokes document.complete or review
-- directly must still have an independent, exact clean result.
create function boss_private.require_registration_scan() returns trigger
language plpgsql security invoker set search_path = '' as $$
begin
  if new.status in ('submitted', 'under_review', 'approved') and not exists (
    select 1 from boss_private.registration_file_scans s
    where s.document_id = new.id and s.object_name = new.object_name
      and s.sha256 = new.upload_sha256 and s.verdict = 'clean'
  ) then
    raise exception 'Private document awaiting review' using errcode = 'PT403';
  end if;
  return new;
end
$$;
revoke all on function boss_private.require_registration_scan() from public, anon, authenticated, service_role, boss_payment_worker;
create trigger require_registration_scan
  before insert or update of status, object_name, upload_sha256 on public.registration_documents
  for each row execute function boss_private.require_registration_scan();

-- Old leases stay unbound. A replacement requires another audited lease,
-- even if both files were processed within a single transaction.
alter table boss_private.document_access_leases add column scanned_object_name text;
create function boss_private.bind_scanned_document_lease() returns trigger
language plpgsql security invoker set search_path = '' as $$
begin
  select d.object_name into new.scanned_object_name
  from public.registration_documents d
  join boss_private.registration_file_scans s on s.document_id = d.id
    and s.object_name = d.object_name and s.sha256 = d.upload_sha256 and s.verdict = 'clean'
  where d.id = new.document_id and d.status <> 'upload_pending' and d.uploaded_at is not null;
  if not found then
    raise exception 'Private document awaiting review' using errcode = 'PT403';
  end if;
  return new;
end
$$;
revoke all on function boss_private.bind_scanned_document_lease() from public, anon, authenticated, service_role, boss_payment_worker;
create trigger bind_scanned_document_lease before insert on boss_private.document_access_leases
  for each row execute function boss_private.bind_scanned_document_lease();

-- Preserve the access, session and emergency checks from 20261002034037.
-- A prior lease cannot open an unscanned file or its replacement. The separate
-- upload-only preflight policy remains limited to the object.upload operation.
create or replace function boss_private.registration_storage_select(p_bucket text,p_name text) returns boolean
language plpgsql stable security definer set search_path = '' as $$
begin
  perform boss_private.require_live_auth();
  return (storage.allow_only_operation('object.get_authenticated')
      or storage.allow_only_operation('object.get_authenticated_info'))
    and p_bucket = 'boss-registration-documents'
    and exists (
      select 1 from public.registration_documents d
      join boss_private.document_access_leases l on l.document_id = d.id
      join boss_private.registration_file_scans s on s.document_id = d.id
        and s.object_name = d.object_name and s.sha256 = d.upload_sha256 and s.verdict = 'clean'
      where d.object_name = p_name and d.status <> 'upload_pending'
        and d.uploaded_at is not null and l.scanned_object_name = d.object_name
        and l.actor_person_id = boss_private.current_person_id()
        and l.auth_session_id = (auth.jwt()->>'session_id')::uuid and l.expires_at > now()
        and ((l.purpose = 'ordinary' and boss_private.registration_can_document(d.id))
          or (l.purpose = 'emergency' and d.snapshot->>'classification' = 'medical'
            and d.snapshot->'emergency_access' = 'true'::jsonb and d.status = 'approved'
            and (d.expires_on is null or d.expires_on >= current_date)
            and boss_private.registration_emergency_authorized(d.participant_id,d.organization_id,l.team_id)))
    );
exception when sqlstate 'PT401' or invalid_text_representation then return false;
end
$$;
