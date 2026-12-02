-- Restore the Reddit reports saved in public.reports_reddit_backup (e.g. after signing a Reddit
-- content licence). One transaction: on any error nothing is changed.
--
-- BEFORE running, re-enable Reddit in the code, otherwise restored reports stay hidden:
--   * src/lib/providerBlocklist.ts   -> EXCLUDED_SOURCE_HOSTS (website)
--   * scrapers/sources.py            -> EXCLUDED_SOURCE_HOSTS (scraper)
-- Then publish the site and run this script in Supabase -> SQL Editor.

do $$
declare
    b          record;
    v_vehicle  uuid;
    v_restored integer := 0;
begin
    for b in select * from public.reports_reddit_backup order by created_at loop
        -- Re-use the vehicle if it still exists, otherwise re-create it from the saved brand/model
        select id into v_vehicle from public.vehicles where brand = b.vehicle_brand and model = b.vehicle_model;
        if v_vehicle is null then
            insert into public.vehicles (brand, model)
            values (b.vehicle_brand, b.vehicle_model)
            on conflict (brand, model) do update set brand = excluded.brand
            returning id into v_vehicle;
        end if;

        insert into public.reports (
            id, vehicle_id, type, description, source_link, source_count, report_date,
            language_original, contradictory_info, estimated_range_km, consulted_at, created_at
        ) values (
            b.id, v_vehicle, b.type, b.description, b.source_link, b.source_count, b.report_date,
            b.language_original, b.contradictory_info, b.estimated_range_km, b.consulted_at, b.created_at
        )
        on conflict do nothing;
        if found then
            v_restored := v_restored + 1;
        end if;

        -- The link is no longer "removed": the scraper may process it again.
        delete from public.removed_sources where source_link = b.source_link;
    end loop;

    perform public.recalculate_all_stats();
    raise notice 'Restored % Reddit reports (backup kept in reports_reddit_backup).', v_restored;
end
$$;
