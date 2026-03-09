-- Add triggers for review validation and stats
CREATE TRIGGER trigger_validate_review_rating
  BEFORE INSERT OR UPDATE ON public.reviews
  FOR EACH ROW EXECUTE FUNCTION public.validate_review_rating();

CREATE TRIGGER trigger_update_mentor_review_stats
  AFTER INSERT OR UPDATE ON public.reviews
  FOR EACH ROW EXECUTE FUNCTION public.update_mentor_review_stats();