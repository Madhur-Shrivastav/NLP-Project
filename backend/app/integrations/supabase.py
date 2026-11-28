from functools import lru_cache
from supabase import create_client, Client
from app.config import settings


@lru_cache
def get_supabase() -> Client:
    # Keep the service-role key on the backend only. Never expose it to React.
    return create_client(
        settings.supabase_url,
        settings.supabase_service_role_key,
    )
