import datetime
import os

from fastapi import APIRouter, HTTPException

from app.services import ai, pricing, store

router = APIRouter(prefix="/api/rfqs", tags=["rfqs"])

ATTACHMENTS_DIR = os.path.join(os.path.dirname(__file__), "..", "..", "static", "attachments")


def _enrich(rfq: dict) -> dict:
    customer = store.get_customer(rfq["customer_id"])
    return {**rfq, "customer_name": customer["name"] if customer else "Unknown"}


@router.get("")
def list_rfqs():
    return [_enrich(r) for r in store.list_rfqs()]


@router.get("/{rfq_id}")
def get_rfq(rfq_id: str):
    rfq = store.get_rfq(rfq_id)
    if rfq is None:
        raise HTTPException(status_code=404, detail="RFQ not found")
    customer = store.get_customer(rfq["customer_id"])
    return {**rfq, "customer": customer}


@router.post("/{rfq_id}/analyze")
def analyze_rfq(rfq_id: str):
    rfq = store.get_rfq(rfq_id)
    if rfq is None:
        raise HTTPException(status_code=404, detail="RFQ not found")

    attachment_path = None
    if rfq.get("attachment"):
        attachment_path = os.path.join(ATTACHMENTS_DIR, rfq["attachment"])

    try:
        analysis = ai.analyze_rfq(rfq["email_body"], attachment_path)
    except Exception as exc:  # noqa: BLE001 - surface the AI error to the UI
        raise HTTPException(status_code=502, detail=f"AI analysis failed: {exc}") from exc

    store.update_rfq(rfq_id, analysis=analysis, status="analyzed")
    return _enrich(store.get_rfq(rfq_id))


@router.post("/{rfq_id}/draft-quote")
def draft_quote(rfq_id: str):
    rfq = store.get_rfq(rfq_id)
    if rfq is None:
        raise HTTPException(status_code=404, detail="RFQ not found")
    if not rfq.get("analysis"):
        raise HTTPException(status_code=400, detail="Analyze the RFQ before drafting a quote")

    catalog = store.list_catalog()
    try:
        draft = ai.draft_quote(rfq["email_body"], rfq["analysis"], catalog)
    except Exception as exc:  # noqa: BLE001 - surface the AI error to the UI
        raise HTTPException(status_code=502, detail=f"AI quote drafting failed: {exc}") from exc

    validated_bom, catalog_notes = pricing.validate_bom_against_catalog(draft["bom"], catalog)

    totals = pricing.compute_quote_totals(
        bom=validated_bom,
        labor_cost_per_unit=draft["labor_cost_per_unit"],
        margin_pct=draft["margin_pct"],
        order_quantity=rfq["quantity"],
    )

    quote = {
        "id": store.next_quote_id(),
        "rfq_id": rfq_id,
        "created_at": datetime.datetime.now().isoformat(timespec="seconds"),
        "bom": validated_bom,
        "labor_cost_per_unit": draft["labor_cost_per_unit"],
        "margin_pct": draft["margin_pct"],
        "lead_time_weeks": draft["lead_time_weeks"],
        "ai_notes": draft["ai_notes"] + catalog_notes,
        "customer_email_draft": draft["customer_email_draft"],
        "order_quantity": rfq["quantity"],
        "discount_pct": 0,
        "status": "draft",
        **totals,
    }
    store.add_quote(quote)
    store.update_rfq(rfq_id, status="draft", quote_id=quote["id"])
    return quote
