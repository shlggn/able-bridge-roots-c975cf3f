
DROP POLICY "Anyone can insert views" ON public.profile_views;
CREATE POLICY "Authenticated can insert views" ON public.profile_views
  FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);
