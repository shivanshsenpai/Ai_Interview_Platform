import os
from pydantic_settings import BaseSettings, SettingsConfigDict

class Settings(BaseSettings):
    DATABASE_URL: str = "sqlite:///./interview_prep.db"
    JWT_SECRET_KEY: str = "supersecretkeyreplaceinproduction1234567890"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60
    
    # AI Config
    # Default to mock if key is empty
    AI_PROVIDER: str = "mock"
    GEMINI_API_KEY: str = ""
    OLLAMA_BASE_URL: str = "http://localhost:11434"
    
    # Upload folder
    UPLOAD_DIR: str = "./app/uploads"

    # Set up config dict for Pydantic Settings v2
    model_config = SettingsConfigDict(
        env_file=os.path.join(os.path.dirname(os.path.dirname(__file__)), ".env"),
        env_file_encoding="utf-8",
        extra="ignore"
    )

settings = Settings()

# Make sure upload directory exists
os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
