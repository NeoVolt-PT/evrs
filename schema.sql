-- Supabase PostgreSQL Schema for EV Real Range & Reliability Global Tracker

-- Enable UUID extension if not already enabled
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Table: vehicles
CREATE TABLE IF NOT EXISTS public.vehicles (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    brand VARCHAR(100) NOT NULL,
    model VARCHAR(100) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    UNIQUE(brand, model)
);

-- Table: reports
CREATE TABLE IF NOT EXISTS public.reports (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    vehicle_id UUID NOT NULL REFERENCES public.vehicles(id) ON DELETE CASCADE,
    type VARCHAR(50) NOT NULL, -- 'Positives', 'Real Range', 'Battery', 'Mechanical', 'Electronics', 'Informational', 'Incentives'
    description TEXT NOT NULL,
    source_link VARCHAR(2048) UNIQUE, -- Used for deduplication
    source_count INTEGER DEFAULT 1 NOT NULL,
    report_date DATE NOT NULL,
    language_original VARCHAR(10) NOT NULL, -- e.g., 'EN', 'PT', 'FR'
    contradictory_info BOOLEAN DEFAULT FALSE NOT NULL,
    estimated_range_km NUMERIC(10, 2),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Safe migration for existing databases
ALTER TABLE public.reports ADD COLUMN IF NOT EXISTS contradictory_info BOOLEAN DEFAULT FALSE NOT NULL;
ALTER TABLE public.reports ADD COLUMN IF NOT EXISTS estimated_range_km NUMERIC(10, 2);
-- When the scraper fetched the original source (shown as "Consulted on" in the UI)
ALTER TABLE public.reports ADD COLUMN IF NOT EXISTS consulted_at TIMESTAMP WITH TIME ZONE;

-- Table: blocked_providers
-- Vehicle-history / VIN-check providers (content policy: not featured on the platform). Publications that mention
-- them are skipped by the scraper and hidden by the web app. Seeded from src/lib/providerBlocklist.seed.json
-- and extended by the scraper's background discovery job.
CREATE TABLE IF NOT EXISTS public.blocked_providers (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(120) NOT NULL UNIQUE,
    aliases TEXT[] DEFAULT '{}' NOT NULL,
    source VARCHAR(20) DEFAULT 'seed' NOT NULL CHECK (source IN ('seed', 'discovered', 'manual')),
    mention_count INTEGER DEFAULT 0 NOT NULL,
    first_seen TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    last_seen TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Table: stats
CREATE TABLE IF NOT EXISTS public.stats (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    vehicle_id UUID NOT NULL REFERENCES public.vehicles(id) ON DELETE CASCADE,
    average_range_km NUMERIC(10, 2),
    average_range_miles NUMERIC(10, 2),
    total_reports INTEGER DEFAULT 0 NOT NULL,
    last_updated TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    UNIQUE(vehicle_id)
);

-- Indexes for high-speed search
CREATE INDEX IF NOT EXISTS idx_vehicles_brand_model ON public.vehicles (brand, model);
CREATE INDEX IF NOT EXISTS idx_reports_vehicle_id ON public.reports (vehicle_id);
CREATE INDEX IF NOT EXISTS idx_reports_type ON public.reports (type);
CREATE INDEX IF NOT EXISTS idx_stats_vehicle_id ON public.stats (vehicle_id);

-- Row Level Security (RLS) for public read access via NEXT_PUBLIC_SUPABASE_ANON_KEY
ALTER TABLE public.vehicles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stats ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.blocked_providers ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies WHERE tablename = 'vehicles' AND policyname = 'Allow public read access on vehicles'
    ) THEN
        CREATE POLICY "Allow public read access on vehicles"
            ON public.vehicles FOR SELECT
            USING (true);
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_policies WHERE tablename = 'reports' AND policyname = 'Allow public read access on reports'
    ) THEN
        CREATE POLICY "Allow public read access on reports"
            ON public.reports FOR SELECT
            USING (true);
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_policies WHERE tablename = 'stats' AND policyname = 'Allow public read access on stats'
    ) THEN
        CREATE POLICY "Allow public read access on stats"
            ON public.stats FOR SELECT
            USING (true);
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_policies WHERE tablename = 'blocked_providers' AND policyname = 'Allow public read access on blocked_providers'
    ) THEN
        CREATE POLICY "Allow public read access on blocked_providers"
            ON public.blocked_providers FOR SELECT
            USING (true);
    END IF;
END
$$;


-- ---------------------------------------------------------------------------
-- report_classification: one row per report classified with the current categories
-- (Positives, Real Range, Battery, Mechanical, Electronics, Informational). Written by the scraper for new
-- reports and by scrapers/reclassify_reports.py for old ones; old_type keeps the previous value (audit/revert).
-- Private: RLS on and NO public policy (service role only).
CREATE TABLE IF NOT EXISTS public.report_classification (
    report_id UUID PRIMARY KEY REFERENCES public.reports(id) ON DELETE CASCADE,
    old_type VARCHAR(50),
    new_type VARCHAR(50) NOT NULL,
    classified_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);
ALTER TABLE public.report_classification ENABLE ROW LEVEL SECURITY;

-- ---------------------------------------------------------------------------
-- pending_analysis: articles the scraper could not analyse because every AI provider failed
-- (daily token quota exhausted, rate limits, outage). Retried on the next daily run
-- (scrapers/pending_queue.py). Private: RLS on and NO public policy (service role only).
CREATE TABLE IF NOT EXISTS public.pending_analysis (
    source_link VARCHAR(2048) PRIMARY KEY,
    article JSONB NOT NULL,
    attempts INTEGER NOT NULL DEFAULT 1,
    last_error TEXT,
    queued_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    next_attempt_at TIMESTAMP WITH TIME ZONE NOT NULL
);
CREATE INDEX IF NOT EXISTS pending_analysis_next_attempt_idx ON public.pending_analysis (next_attempt_at);
ALTER TABLE public.pending_analysis ENABLE ROW LEVEL SECURITY;

-- ---------------------------------------------------------------------------
-- Publication removal (author requests)
-- removed_sources: links that were removed on request; the scraper skips them so they are never re-added.
-- Private: RLS on and NO public policy (only the service role / SQL editor can read or write it).
CREATE TABLE IF NOT EXISTS public.removed_sources (
    source_link VARCHAR(2048) PRIMARY KEY,
    report_id UUID,
    reason TEXT,
    removed_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);
ALTER TABLE public.removed_sources ENABLE ROW LEVEL SECURITY;

-- Usage (Supabase SQL Editor):  select public.remove_publication('<report uuid>', 'Author request');
-- Deletes the report, remembers its link, and recalculates the vehicle's stats in one transaction.
CREATE OR REPLACE FUNCTION public.remove_publication(p_report_id UUID, p_reason TEXT DEFAULT 'Author request')
RETURNS TEXT
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
    v_vehicle UUID;
    v_link TEXT;
BEGIN
    SELECT vehicle_id, source_link INTO v_vehicle, v_link FROM public.reports WHERE id = p_report_id;
    IF NOT FOUND THEN
        RETURN 'Not found: ' || p_report_id;
    END IF;

    IF v_link IS NOT NULL THEN
        INSERT INTO public.removed_sources (source_link, report_id, reason)
        VALUES (v_link, p_report_id, p_reason)
        ON CONFLICT (source_link) DO NOTHING;
    END IF;

    DELETE FROM public.reports WHERE id = p_report_id;

    UPDATE public.stats s SET
        total_reports = (SELECT count(*) FROM public.reports r WHERE r.vehicle_id = v_vehicle),
        average_range_km = (SELECT round(avg(r.estimated_range_km), 2) FROM public.reports r
                            WHERE r.vehicle_id = v_vehicle AND r.estimated_range_km IS NOT NULL),
        average_range_miles = (SELECT round(avg(r.estimated_range_km) * 0.621371, 2) FROM public.reports r
                               WHERE r.vehicle_id = v_vehicle AND r.estimated_range_km IS NOT NULL),
        last_updated = timezone('utc'::text, now())
    WHERE s.vehicle_id = v_vehicle;

    RETURN 'Removed ' || p_report_id || ' (' || coalesce(v_link, 'no link') || ')';
END;
$$;
-- Functions in "public" are callable by anyone via the API unless revoked: admin-only.
REVOKE ALL ON FUNCTION public.remove_publication(UUID, TEXT) FROM PUBLIC, anon, authenticated;

-- Recalculate stats (total_reports, average range) for EVERY vehicle from the current reports.
-- Usage (Supabase SQL Editor):  select public.recalculate_all_stats();
CREATE OR REPLACE FUNCTION public.recalculate_all_stats()
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
    v_rows INTEGER;
BEGIN
    INSERT INTO public.stats (vehicle_id, total_reports, average_range_km, average_range_miles, last_updated)
    SELECT v.id,
           count(r.id),
           round(avg(r.estimated_range_km), 2),              -- avg() ignores NULL ranges
           round(avg(r.estimated_range_km) * 0.621371, 2),
           timezone('utc'::text, now())
    FROM public.vehicles v
    LEFT JOIN public.reports r ON r.vehicle_id = v.id
    GROUP BY v.id
    ON CONFLICT (vehicle_id) DO UPDATE SET
        total_reports = EXCLUDED.total_reports,
        average_range_km = EXCLUDED.average_range_km,
        average_range_miles = EXCLUDED.average_range_miles,
        last_updated = EXCLUDED.last_updated;
    GET DIAGNOSTICS v_rows = ROW_COUNT;
    RETURN v_rows;
END;
$$;
REVOKE ALL ON FUNCTION public.recalculate_all_stats() FROM PUBLIC, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Backup of Reddit reports removed for licensing reasons, kept so they can be restored if a
-- Reddit content agreement is signed (scripts/sql/restore_reddit_reports.sql).
-- Same columns as reports (incl. primary key / unique source_link) + the vehicle's brand/model,
-- so a report can be restored even if its vehicle row was deleted meanwhile.
-- Private: RLS on and NO public policy.
CREATE TABLE IF NOT EXISTS public.reports_reddit_backup (
    LIKE public.reports INCLUDING DEFAULTS INCLUDING CONSTRAINTS INCLUDING INDEXES
);
ALTER TABLE public.reports_reddit_backup ADD COLUMN IF NOT EXISTS vehicle_brand VARCHAR(100);
ALTER TABLE public.reports_reddit_backup ADD COLUMN IF NOT EXISTS vehicle_model VARCHAR(100);
ALTER TABLE public.reports_reddit_backup ADD COLUMN IF NOT EXISTS backed_up_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL;
ALTER TABLE public.reports_reddit_backup ENABLE ROW LEVEL SECURITY;

-- ---------------------------------------------------------------------------
-- PRIVATE tables: never readable or writable through the public API (anon / authenticated keys).
-- RLS alone is not enough if someone later disables it or adds a policy in the dashboard, so table
-- privileges are revoked too. The scraper uses the service role, which bypasses both.
DO $$
DECLARE
    t   TEXT;
    pol RECORD;
BEGIN
    FOREACH t IN ARRAY ARRAY['removed_sources', 'reports_reddit_backup', 'pending_analysis', 'report_classification']
    LOOP
        EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
        FOR pol IN SELECT policyname FROM pg_policies WHERE schemaname = 'public' AND tablename = t LOOP
            EXECUTE format('DROP POLICY %I ON public.%I', pol.policyname, t);
        END LOOP;
        EXECUTE format('REVOKE ALL ON TABLE public.%I FROM anon, authenticated', t);
    END LOOP;
END
$$;
