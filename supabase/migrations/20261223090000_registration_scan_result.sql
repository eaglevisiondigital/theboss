-- The previous uploader and timestamp belong to the historical version.
-- A clean result (or waiver) cannot substitute for completing this intent.
create or replace function boss_private.require_registration_scan() returns trigger
language plpgsql security invoker set search_path = '' as $$
begin
  if new.status = 'upload_pending' then
    new.uploaded_by_person_id := null;
    new.uploaded_at := null;
  elsif new.status in ('submitted', 'under_review', 'approved') and not exists (
    select 1 from boss_private.registration_file_scans s
    where s.document_id = new.id and s.object_name = new.object_name
      and s.sha256 = new.upload_sha256 and s.verdict = 'clean'
  ) then
    raise exception 'Private document awaiting review' using errcode = 'PT403';
  end if;
  return new;
end
$$;

-- Private handoff after signature verification by an independent scanner.
-- No account, API or worker privilege. Only the original authorized session
-- can complete the upload through the existing registration command.
create function boss_private.record_registration_scan(
  p_document_id uuid, p_object_name text, p_sha256 text, p_verdict text
) returns boolean
language plpgsql security invoker set search_path = '' as $$
declare
  doc public.registration_documents%rowtype;
begin
  if p_verdict is null or p_verdict not in ('clean', 'blocked') then
    return false;
  end if;

  -- Serialize with completion and renewal. A result for a previous intent
  -- must never attach to a replacement, even one with identical bytes.
  select * into doc from public.registration_documents
  where id = p_document_id and object_name = p_object_name and upload_sha256 = p_sha256
  for update;
  if not found then return false; end if;

  if doc.status = 'upload_pending' then
    if not exists (
      select 1 from public.document_upload_intents i
      join storage.objects o on o.bucket_id = 'boss-registration-documents'
        and o.name = i.object_name and o.metadata->>'mimetype' = i.mime_type
        and o.metadata->>'size' = i.size_bytes::text
      where i.document_id = doc.id and i.organization_id = doc.organization_id
        and i.object_name = doc.object_name and i.sha256 = doc.upload_sha256
        and i.mime_type = doc.upload_mime_type and i.size_bytes = doc.upload_size_bytes
        and i.consumed_at is null and i.expires_at > clock_timestamp()
    ) then return false; end if;
    insert into boss_private.registration_file_scans (document_id, object_name, sha256, verdict)
      values (doc.id, doc.object_name, doc.upload_sha256, p_verdict)
      on conflict (object_name) do nothing;
  end if;

  -- A retry after completion may acknowledge the original exact result,
  -- but can never clear a block, rewrite history or backfill a legacy file.
  return exists (
    select 1 from boss_private.registration_file_scans s
    where s.document_id = doc.id and s.object_name = doc.object_name
      and s.sha256 = doc.upload_sha256 and s.verdict = p_verdict
  );
end
$$;
revoke all on function boss_private.record_registration_scan(uuid,text,text,text)
  from public, anon, authenticated, service_role, boss_payment_worker;
