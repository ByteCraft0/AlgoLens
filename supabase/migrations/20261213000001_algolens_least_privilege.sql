begin;

revoke all privileges on table
  public.profiles, public.user_preferences, public.user_algorithm_progress,
  public.user_saved_algorithms, public.user_learning_activity, public.account_deletion_challenges
from public, anon, authenticated, service_role;

grant select, insert, update, delete on table
  public.profiles, public.user_preferences, public.user_algorithm_progress,
  public.user_saved_algorithms, public.user_learning_activity
to authenticated, service_role;

grant select, insert, update, delete on table public.account_deletion_challenges to service_role;

commit;
