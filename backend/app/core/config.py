from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    app_name: str = "Princess AI API"
    app_env: str = "development"
    api_v1_prefix: str = "/api/v1"
    database_url: str = "postgresql://postgres:postgres@localhost:5432/princess_ai"
    gemini_api_key: str = ""
    try_on_model: str = "gemini-2.5-flash-image"
    web_dir: str = ""

    # Payments (Stripe). Use a restricted key (rk_) or test secret key (sk_test_) — never commit it.
    stripe_secret_key: str = ""
    stripe_webhook_secret: str = ""
    # Only behind a TLS-inspecting proxy: path to its CA bundle. Leave empty on normal hosting.
    stripe_ca_bundle: str = ""
    # Public address of the site, used for Checkout return URLs, e.g. https://princessai.style
    public_base_url: str = ""
    # When false, try-on is free (local demos only). Production keeps it true.
    require_payment: bool = True

    # Accounts and login codes
    store_path: str = "data/princess.db"
    resend_api_key: str = ""
    email_from: str = "Princess AI <login@princessai.style>"

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )


settings = Settings()
