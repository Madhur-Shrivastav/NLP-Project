from fastapi import Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from app.integrations.supabase import get_supabase

bearer_scheme = HTTPBearer(auto_error=False)


def get_current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
) -> dict:
    if credentials is None:
        raise HTTPException(status_code=401, detail="Missing Supabase access token.")

    token = credentials.credentials
    try:
        response = get_supabase().auth.get_user(token)
        user = response.user
        if user is None:
            raise ValueError("No user returned")
        return {"id": str(user.id), "email": user.email}
    except Exception:
        raise HTTPException(status_code=401, detail="Invalid or expired access token.")
