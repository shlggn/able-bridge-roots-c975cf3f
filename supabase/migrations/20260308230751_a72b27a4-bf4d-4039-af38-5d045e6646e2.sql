
-- Saved mentors table
CREATE TABLE public.saved_mentors (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  mentee_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  mentor_id uuid REFERENCES public.mentor_profiles(user_id) ON DELETE CASCADE NOT NULL,
  saved_at timestamptz DEFAULT now(),
  UNIQUE (mentee_id, mentor_id)
);

ALTER TABLE public.saved_mentors ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own saved mentors" ON public.saved_mentors
  FOR SELECT TO authenticated USING (auth.uid() = mentee_id);
CREATE POLICY "Users can save mentors" ON public.saved_mentors
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = mentee_id);
CREATE POLICY "Users can unsave mentors" ON public.saved_mentors
  FOR DELETE TO authenticated USING (auth.uid() = mentee_id);

-- Full-text search on mentor_profiles
ALTER TABLE public.mentor_profiles ADD COLUMN IF NOT EXISTS search_vector tsvector;

CREATE OR REPLACE FUNCTION public.update_mentor_search_vector()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  NEW.search_vector := to_tsvector('english',
    coalesce(NEW.headline, '') || ' ' ||
    coalesce(NEW.bio, '') || ' ' ||
    coalesce(NEW.community_statement, '') || ' ' ||
    coalesce(NEW.location, '') || ' ' ||
    coalesce(array_to_string(NEW.languages, ' '), '')
  );
  RETURN NEW;
END;
$$;

CREATE TRIGGER update_mentor_search_vector_trigger
  BEFORE INSERT OR UPDATE ON public.mentor_profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.update_mentor_search_vector();

CREATE INDEX idx_mentor_profiles_search ON public.mentor_profiles USING GIN (search_vector);

-- Also need to search by profile full_name, so create a function for discover
CREATE OR REPLACE FUNCTION public.search_mentors(
  search_query text DEFAULT '',
  sort_by text DEFAULT 'recommended',
  page_limit int DEFAULT 12,
  page_offset int DEFAULT 0
)
RETURNS TABLE (
  user_id uuid,
  username text,
  headline text,
  bio text,
  community_statement text,
  avatar_url text,
  location text,
  timezone text,
  languages text[],
  accessibility_offerings text[],
  response_time text,
  verified boolean,
  completeness_score int,
  total_sessions int,
  average_rating float,
  review_count int,
  created_at timestamptz,
  full_name text,
  expertise_areas text[],
  disability_types text[],
  disability_visibility text
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  RETURN QUERY
  SELECT
    mp.user_id, mp.username, mp.headline, mp.bio, mp.community_statement,
    mp.avatar_url, mp.location, mp.timezone, mp.languages,
    mp.accessibility_offerings, mp.response_time, mp.verified,
    mp.completeness_score, mp.total_sessions, mp.average_rating,
    mp.review_count, mp.created_at,
    p.full_name, p.expertise_areas, p.disability_types, p.disability_visibility
  FROM public.mentor_profiles mp
  JOIN public.profiles p ON p.id = mp.user_id
  WHERE (mp.verified = true OR mp.completeness_score > 60)
    AND (
      search_query = '' OR
      mp.search_vector @@ plainto_tsquery('english', search_query) OR
      p.full_name ILIKE '%' || search_query || '%' OR
      EXISTS (SELECT 1 FROM unnest(p.expertise_areas) ea WHERE ea ILIKE '%' || search_query || '%')
    )
  ORDER BY
    CASE WHEN sort_by = 'highest_rated' THEN mp.average_rating END DESC NULLS LAST,
    CASE WHEN sort_by = 'most_sessions' THEN mp.total_sessions END DESC,
    CASE WHEN sort_by = 'newest' THEN mp.created_at END DESC,
    CASE WHEN sort_by = 'recommended' OR sort_by = '' THEN mp.completeness_score END DESC
  LIMIT page_limit
  OFFSET page_offset;
END;
$$;
