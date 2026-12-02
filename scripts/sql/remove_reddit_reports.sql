-- Remove ALL published Reddit articles, exactly like an emailed removal request, AFTER backing them up.
--   1. copies every Reddit report (+ its vehicle brand/model) into public.reports_reddit_backup
--   2. verifies the backup holds every one of them; otherwise aborts and deletes NOTHING
--   3. calls remove_publication() for each (deletes it, remembers its link in removed_sources,
--      recalculates that vehicle's stats)
-- Everything runs in ONE transaction: on any error nothing is changed.
-- Restore later with scripts/sql/restore_reddit_reports.sql.
-- Run in Supabase -> SQL Editor AFTER running the latest schema.sql.

do $$
declare
    v_total  integer;
    v_backed integer;
    rec      record;  -- not named r: that is also a table alias below (PL/pgSQL would reject it as ambiguous)
begin
    if to_regclass('public.reports_reddit_backup') is null then
        raise exception 'Table reports_reddit_backup is missing: run the latest schema.sql first.';
    end if;

    select count(*) into v_total
    from public.reports
    where source_link ~* '^https?://([a-z0-9-]+\.)*(reddit\.com|redd\.it)(/|$)';

    -- 1. Backup (idempotent: re-running never duplicates rows)
    insert into public.reports_reddit_backup (
        id, vehicle_id, type, description, source_link, source_count, report_date,
        language_original, contradictory_info, estimated_range_km, consulted_at, created_at,
        vehicle_brand, vehicle_model
    )
    select r.id, r.vehicle_id, r.type, r.description, r.source_link, r.source_count, r.report_date,
           r.language_original, r.contradictory_info, r.estimated_range_km, r.consulted_at, r.created_at,
           v.brand, v.model
    from public.reports r
    join public.vehicles v on v.id = r.vehicle_id
    where r.source_link ~* '^https?://([a-z0-9-]+\.)*(reddit\.com|redd\.it)(/|$)'
    on conflict do nothing;

    -- 2. Verify: every report about to be deleted must be in the backup
    select count(*) into v_backed
    from public.reports r
    where r.source_link ~* '^https?://([a-z0-9-]+\.)*(reddit\.com|redd\.it)(/|$)'
      and exists (select 1 from public.reports_reddit_backup b where b.id = r.id);

    if v_backed <> v_total then
        raise exception 'Backup incomplete (% of % Reddit reports). Nothing was deleted.', v_backed, v_total;
    end if;

    -- 3. Remove each one through the standard removal path
    for rec in
        select id from public.reports
        where source_link ~* '^https?://([a-z0-9-]+\.)*(reddit\.com|redd\.it)(/|$)'
    loop
        perform public.remove_publication(rec.id, 'Removal request: Reddit content (backed up in reports_reddit_backup)');
    end loop;

    raise notice 'Backed up and removed % Reddit reports.', v_total;
end
$$;

-- Check afterwards (both should match the number reported above / 0):
-- select count(*) as in_backup from public.reports_reddit_backup;
-- select count(*) as reddit_still_published from public.reports
--   where source_link ~* '^https?://([a-z0-9-]+\.)*(reddit\.com|redd\.it)(/|$)';
