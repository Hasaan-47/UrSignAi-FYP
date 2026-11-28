"""
Centralized app configuration.
Loads from .env — nothing hardcoded elsewhere in the codebase.
"""
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    # App
    app_name: str = "UrSignAI Backend"
    app_env: str = "development"
    debug: bool = True

    # Model assets
    model_path: str = "assets/ursignai_best_model.h5"
    label_map_path: str = "assets/label_map.json"
    cache_path: str = "assets/ursignai_cache.npz"

    # Model input spec — verified during Phase 1 training, treat as fixed constants
    sequence_length: int = 60
    feature_dim: int = 126
    
    # API Key
    gemini_api_key: str = ""
    gemini_model: str = "gemini-flash-lite-latest"

    # Server
    host: str = "0.0.0.0"
    port: int = 8000

    # Supabase
    supabase_url: str
    supabase_anon_key: str
    supabase_service_role_key: str

    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8")


settings = Settings()