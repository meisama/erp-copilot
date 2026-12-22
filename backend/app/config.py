"""Backend-only AI generation settings.

Deliberately not exposed in the UI — adjust via environment variables
(e.g. in backend/.env) and restart the backend to take effect.
"""
import os

# Which LangChain chat model integration to use: "openai" or "groq" today
# (see app/services/ai.py:get_chat_model). Adding another provider later
# just means installing its langchain-* package and adding a branch there.
LLM_PROVIDER = os.environ.get("LLM_PROVIDER", "openai")

# Model name passed straight through to the provider's LangChain client.
# - openai: e.g. "gpt-4o" (vision-capable, good default)
# - groq: e.g. "llama-3.3-70b-versatile" (text only, fast/cheap - fine for
#   draft_quote) or "meta-llama/llama-4-scout-17b-16e-instruct" (vision-
#   capable, needed for analyze_rfq on RFQs with a drawing attached).
#   Check your Groq console for the current model catalog - names change.
LLM_MODEL = os.environ.get("LLM_MODEL", "gpt-4o")

LLM_TEMPERATURE = float(os.environ.get("LLM_TEMPERATURE", "0"))
LLM_MAX_TOKENS = int(os.environ.get("LLM_MAX_TOKENS", "4096"))
