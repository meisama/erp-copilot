import os

from dotenv import load_dotenv
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

load_dotenv()

from app import config  # noqa: E402
from app.routers import catalog, customers, dashboard, quotes, rfqs  # noqa: E402

_PROVIDER_KEY_ENV = {"openai": "OPENAI_API_KEY", "anthropic": "ANTHROPIC_API_KEY", "groq": "GROQ_API_KEY"}

app = FastAPI(title="PrecisionMotion RFQ Copilot API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

STATIC_DIR = os.path.join(os.path.dirname(__file__), "..", "static")
app.mount("/static", StaticFiles(directory=STATIC_DIR), name="static")

app.include_router(rfqs.router)
app.include_router(quotes.router)
app.include_router(catalog.router)
app.include_router(customers.router)
app.include_router(dashboard.router)


@app.get("/api/health")
def health():
    key_env = _PROVIDER_KEY_ENV.get(config.LLM_PROVIDER, "")
    return {
        "status": "ok",
        "llm_provider": config.LLM_PROVIDER,
        "llm_model": config.LLM_MODEL,
        "api_key_configured": bool(os.environ.get(key_env)) if key_env else False,
    }
