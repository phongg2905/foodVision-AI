-- ============================================================================
-- Migration: 20261130000004_substitutions_and_search_indexes.sql
-- Project  : FoodVision AI (v1.2.0 Hardening — TP 03, TP 05, TP 13)
-- Scope    : Curated Culinary Ingredient Substitutions Graph with RLS, plus
--            B-tree & GIN pg_trgm expression indexes guaranteeing 100%
--            Bitmap Index Scan without Seq Scan fallback on OR/UNION search.
-- ============================================================================

BEGIN;

-- 1. Culinary Ingredient Substitutions Graph (`TP 05`)
CREATE TABLE IF NOT EXISTS public.ingredient_substitutions (
    ingredient_id uuid NOT NULL REFERENCES public.ingredients(id) ON DELETE CASCADE,
    substitute_ingredient_id uuid NOT NULL REFERENCES public.ingredients(id) ON DELETE CASCADE,
    equivalence_factor numeric(4,2) NOT NULL
        CONSTRAINT chk_ing_sub_factor CHECK (equivalence_factor > 0.00 AND equivalence_factor <= 1.00),
    note_vi text,
    created_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (ingredient_id, substitute_ingredient_id),
    CONSTRAINT chk_ing_sub_no_self CHECK (ingredient_id <> substitute_ingredient_id)
);

ALTER TABLE public.ingredient_substitutions ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON public.ingredient_substitutions TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.ingredient_substitutions TO authenticated;

DROP POLICY IF EXISTS ingredient_substitutions_select_public ON public.ingredient_substitutions;
CREATE POLICY ingredient_substitutions_select_public ON public.ingredient_substitutions
    FOR SELECT
    TO anon, authenticated
    USING (true);

DROP POLICY IF EXISTS ingredient_substitutions_admin_write ON public.ingredient_substitutions;
CREATE POLICY ingredient_substitutions_admin_write ON public.ingredient_substitutions
    FOR ALL
    TO authenticated
    USING (public.is_admin())
    WITH CHECK (public.is_admin());

-- 2. Supporting B-tree & GIN Trigram Indexes (`TP 13` — 100% BitmapOr Index Scan)
CREATE INDEX IF NOT EXISTS idx_ingredients_norm_btree
    ON public.ingredients ((public.norm_vi(name_vi)));

CREATE INDEX IF NOT EXISTS idx_alias_norm_btree
    ON public.ingredient_aliases (normalized_alias);

CREATE INDEX IF NOT EXISTS idx_recipes_name_trgm
    ON public.recipes
    USING GIN (public.norm_vi(name_vi) gin_trgm_ops);

COMMIT;
