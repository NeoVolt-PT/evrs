-- Remove ALL published Reddit articles, exactly like an emailed removal request:
-- remove_publication() is called for each one (deletes the report, remembers its link in
-- removed_sources so the scraper never re-adds it, and recalculates that vehicle's stats).
-- Run in Supabase -> SQL Editor AFTER running the latest schema.sql.

-- Optional preview: how many Reddit articles are published?
-- select count(*) from public.reports
-- where source_link ~* '^https?://([a-z0-9-]+\.)*(reddit\.com|redd\.it)(/|$)';

select public.remove_publication(id, 'Removal request: Reddit content') as result
from public.reports
where source_link ~* '^https?://([a-z0-9-]+\.)*(reddit\.com|redd\.it)(/|$)';
