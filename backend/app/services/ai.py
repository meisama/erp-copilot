import base64
import json
import os
from functools import lru_cache
from typing import TypeVar

from langchain_core.language_models.chat_models import BaseChatModel
from langchain_core.messages import HumanMessage
from pydantic import BaseModel

from app import config
from app.services.ai_schemas import QuoteDraftResult, RequirementsResult

T = TypeVar("T", bound=BaseModel)

# Substrings seen when a model mis-names or malforms the forced tool call itself
# (a transient generation quirk - not reproducible even at temperature 0, and the
# content is otherwise fine on retry). Deliberately narrow: do NOT retry on rate
# limits, auth errors, or network failures - retrying those immediately just
# doubles cost/latency for an error that will not go away.
_RETRYABLE_MARKERS = (
    "tool_use_failed", "tool call validation failed", "Failed to call a function")


def _invoke_structured(model: BaseChatModel, schema: type[T], prompt_input) -> T:
    structured = model.with_structured_output(schema)
    try:
        return structured.invoke(prompt_input)
    except Exception as exc:
        if not any(marker in str(exc) for marker in _RETRYABLE_MARKERS):
            raise
        return structured.invoke(prompt_input)


@lru_cache
def get_chat_model() -> BaseChatModel:
    """Factory for the active LangChain chat model.

    `LLM_PROVIDER` picks the branch (backend/app/config.py, via env var -
    not a UI control). Adding a new provider is installing its langchain-*
    package and adding a branch here - callers never touch the provider
    directly, they just call `.with_structured_output(...)` on whatever
    this returns.
    """
    if config.LLM_PROVIDER == "openai":
        from langchain_openai import ChatOpenAI

        return ChatOpenAI(
            model=config.LLM_MODEL,
            temperature=config.LLM_TEMPERATURE,
            max_tokens=config.LLM_MAX_TOKENS,
        )
    if config.LLM_PROVIDER == "groq":
        from langchain_groq import ChatGroq

        return ChatGroq(
            model=config.LLM_MODEL,
            temperature=config.LLM_TEMPERATURE,
            max_tokens=config.LLM_MAX_TOKENS,
        )
    raise ValueError(f"Unsupported LLM_PROVIDER: {config.LLM_PROVIDER!r}")


def analyze_rfq(email_body: str, attachment_path: str | None) -> dict:
    content: list[dict] = [
        {
            "type": "text",
            "text": (
                "Below is a customer RFQ email for an industrial gearbox/servo motor component. Extract the "
                "requirements that actually matter for sizing a gearbox/motor and building a quote, from the "
                "email text AND the attached engineering drawing image if one is provided. Tag each item "
                "with its source ('email' or 'drawing').\n\n"
                "Consolidate: merge closely related details into ONE item instead of listing every sub-"
                "detail separately - e.g. combine keyway width + depth + standard into a single 'Keyway' "
                "item, and bolt circle diameter + hole count + size into a single 'Mounting bolt pattern' "
                "item. Skip administrative drawing fields (drawing number, revision, date, units, "
                "projection). Aim for at most 12 items total, not an exhaustive dimension-by-dimension dump.\n\n"
                "For each item, include 'evidence': at most 5 words - either a short verbatim fragment from "
                "the email, or a terse drawing location (e.g. 'front view dim', 'notes block'). Not a full "
                "sentence. Also give a numeric 'confidence' from 0 to 1 (not a word).\n\n"
                "Be concise: summary is one sentence. Each value is just the number/spec, no restating the "
                "parameter name. Leave note empty unless flagging a real conflict or gap - when you do, "
                "keep it under 10 words.\n\n"
                f"--- EMAIL BODY ---\n{email_body}"
            ),
        }
    ]

    if attachment_path and os.path.exists(attachment_path):
        with open(attachment_path, "rb") as f:
            image_b64 = base64.standard_b64encode(f.read()).decode("utf-8")
        content.append({"type": "image", "base64": image_b64,
                       "mime_type": "image/png"})

    result = _invoke_structured(get_chat_model(), RequirementsResult, [
                                HumanMessage(content=content)])
    return result.model_dump()


def draft_quote(email_body: str, analysis: dict, catalog: list[dict]) -> dict:
    prompt = (
        "You are drafting a bill of materials and price recommendation for an industrial gearbox/servo "
        "motor RFQ.\n\n"
        "Use ONLY parts from the catalog below (reference them by exact part_no). Pick a per-unit BOM that "
        "best satisfies the extracted requirements. If a requirement doesn't have a good catalog match "
        "(e.g. a custom bolt pattern), still pick the closest catalog part and flag the gap in ai_notes "
        "with the lead-time impact.\n\n"
        "Also draft a customer_email_draft - see its field description for exactly what it should (and "
        "should not) contain.\n\n"
        "Parts in category 'Actuators' are complete, ready-to-install products: if the customer asks for an actuator, quote the best-fitting actuator as a single BOM line - never assemble one from motors, gearboxes and components. If the request is a general product-range inquiry rather than a firm specification, quote the single best-fitting product for the stated application as a starting point, list the other suitable catalog options (part_no and one-line spec) in ai_notes, and in the customer email briefly present those options and propose a call to confirm the load case. If no catalog product fits the request at all, say so in ai_notes instead of forcing an unrelated BOM.\n\n"
        "Keep ai_notes concise; write customer_email_draft in full as its field description specifies.\n\n"
        f"--- CUSTOMER EMAIL ---\n{email_body}\n\n"
        f"--- EXTRACTED REQUIREMENTS ---\n{json.dumps(analysis, indent=2)}\n\n"
        f"--- PARTS CATALOG ---\n{json.dumps(catalog, indent=2)}"
    )

    result = _invoke_structured(get_chat_model(), QuoteDraftResult, prompt)
    return result.model_dump()


def revise_quote(email_body: str, analysis: dict, catalog: list[dict], current_quote: dict, feedback: str) -> dict:
    current_draft = {
        "bom": current_quote["bom"],
        "labor_cost_per_unit": current_quote["labor_cost_per_unit"],
        "margin_pct": current_quote["margin_pct"],
        "lead_time_weeks": current_quote["lead_time_weeks"],
        "ai_notes": current_quote["ai_notes"],
        "customer_email_draft": current_quote["customer_email_draft"],
    }
    prompt = (
        "You previously drafted a bill of materials and price recommendation for this industrial "
        "gearbox/servo motor RFQ. An engineer reviewed your draft and left feedback below - revise the "
        "BOM, pricing, lead time, and customer email to address it. Use ONLY parts from the catalog below "
        "(reference them by exact part_no). If the feedback asks for something no catalog part supports, "
        "pick the closest part and flag the gap in ai_notes instead of inventing a part_no.\n\n"
        "Parts in category 'Actuators' are complete, ready-to-install products: if the customer asks for an actuator, quote the best-fitting actuator as a single BOM line - never assemble one from motors, gearboxes and components. If the request is a general product-range inquiry rather than a firm specification, quote the single best-fitting product for the stated application as a starting point, list the other suitable catalog options (part_no and one-line spec) in ai_notes, and in the customer email briefly present those options and propose a call to confirm the load case. If no catalog product fits the request at all, say so in ai_notes instead of forcing an unrelated BOM.\n\n"
        "Keep ai_notes concise; write customer_email_draft in full as its field description specifies.\n\n"
        f"--- CUSTOMER EMAIL ---\n{email_body}\n\n"
        f"--- EXTRACTED REQUIREMENTS ---\n{json.dumps(analysis, indent=2)}\n\n"
        f"--- PARTS CATALOG ---\n{json.dumps(catalog, indent=2)}\n\n"
        f"--- YOUR PREVIOUS DRAFT ---\n{json.dumps(current_draft, indent=2)}\n\n"
        f"--- ENGINEER FEEDBACK ---\n{feedback}"
    )

    result = _invoke_structured(get_chat_model(), QuoteDraftResult, prompt)
    return result.model_dump()
