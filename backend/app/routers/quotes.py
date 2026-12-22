from typing import Literal, Optional

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

from app.models import BomLine
from app.services import ai, pricing, store

router = APIRouter(prefix="/api/quotes", tags=["quotes"])


def _enrich(quote: dict) -> dict:
    rfq = store.get_rfq(quote["rfq_id"])
    customer = store.get_customer(rfq["customer_id"]) if rfq else None
    return {
        **quote,
        "rfq_subject": rfq["subject"] if rfq else "Unknown RFQ",
        "customer_name": customer["name"] if customer else "Unknown",
    }


@router.get("")
def list_quotes():
    return [_enrich(q) for q in store.list_quotes()]


@router.get("/{quote_id}")
def get_quote(quote_id: str):
    quote = store.get_quote(quote_id)
    if quote is None:
        raise HTTPException(status_code=404, detail="Quote not found")
    return _enrich(quote)


class QuoteUpdate(BaseModel):
    bom: Optional[list[BomLine]] = None
    labor_cost_per_unit: Optional[float] = None
    margin_pct: Optional[float] = None
    discount_pct: Optional[float] = Field(default=None, ge=0, le=20)
    lead_time_weeks: Optional[int] = None
    customer_email_draft: Optional[str] = None
    status: Optional[Literal["draft", "sent"]] = None


class ReviseRequest(BaseModel):
    feedback: str


def _assert_editable(quote: dict) -> None:
    if quote["status"] == "sent":
        raise HTTPException(
            status_code=409,
            detail="This quote was already sent to the customer and is locked from further edits.",
        )


@router.patch("/{quote_id}")
def update_quote(quote_id: str, update: QuoteUpdate):
    quote = store.get_quote(quote_id)
    if quote is None:
        raise HTTPException(status_code=404, detail="Quote not found")
    _assert_editable(quote)

    if update.bom is not None:
        # Manual edit path: guard against a part_no that doesn't exist in the catalog,
        # but keep the engineer's own unit_cost (they're expected to override pricing).
        validated_bom, catalog_notes = pricing.validate_bom_against_catalog(
            [line.model_dump() for line in update.bom], store.list_catalog(), overwrite_cost=False
        )
        quote["bom"] = validated_bom
        if catalog_notes:
            quote["ai_notes"] = quote["ai_notes"] + catalog_notes
    if update.labor_cost_per_unit is not None:
        quote["labor_cost_per_unit"] = update.labor_cost_per_unit
    if update.margin_pct is not None:
        quote["margin_pct"] = update.margin_pct
    if update.discount_pct is not None:
        quote["discount_pct"] = update.discount_pct
    if update.lead_time_weeks is not None:
        quote["lead_time_weeks"] = update.lead_time_weeks
    if update.customer_email_draft is not None:
        quote["customer_email_draft"] = update.customer_email_draft
    if update.status is not None:
        quote["status"] = update.status
        rfq = store.get_rfq(quote["rfq_id"])
        if rfq and update.status == "sent":
            store.update_rfq(rfq["id"], status="sent")

    totals = pricing.compute_quote_totals(
        bom=quote["bom"],
        labor_cost_per_unit=quote["labor_cost_per_unit"],
        margin_pct=quote["margin_pct"],
        order_quantity=quote["order_quantity"],
        discount_pct=quote.get("discount_pct", 0),
    )
    quote.update(totals)

    return _enrich(quote)


@router.post("/{quote_id}/revise")
def revise_quote(quote_id: str, body: ReviseRequest):
    quote = store.get_quote(quote_id)
    if quote is None:
        raise HTTPException(status_code=404, detail="Quote not found")
    _assert_editable(quote)

    rfq = store.get_rfq(quote["rfq_id"])
    if rfq is None:
        raise HTTPException(status_code=404, detail="RFQ for this quote not found")

    catalog = store.list_catalog()
    try:
        revised = ai.revise_quote(rfq["email_body"], rfq["analysis"], catalog, quote, body.feedback)
    except Exception as exc:  # noqa: BLE001 - surface the AI error to the UI
        raise HTTPException(status_code=502, detail=f"AI revision failed: {exc}") from exc

    validated_bom, catalog_notes = pricing.validate_bom_against_catalog(revised["bom"], catalog)
    totals = pricing.compute_quote_totals(
        bom=validated_bom,
        labor_cost_per_unit=revised["labor_cost_per_unit"],
        margin_pct=revised["margin_pct"],
        order_quantity=quote["order_quantity"],
        discount_pct=quote.get("discount_pct", 0),
    )

    quote.update(
        {
            "bom": validated_bom,
            "labor_cost_per_unit": revised["labor_cost_per_unit"],
            "margin_pct": revised["margin_pct"],
            "lead_time_weeks": revised["lead_time_weeks"],
            "ai_notes": revised["ai_notes"] + catalog_notes,
            "customer_email_draft": revised["customer_email_draft"],
            **totals,
        }
    )

    return _enrich(quote)
