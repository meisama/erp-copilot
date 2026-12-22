from datetime import datetime

from fastapi import APIRouter

from app.services import store

router = APIRouter(prefix="/api/dashboard", tags=["dashboard"])


@router.get("/stats")
def get_stats():
    rfqs = store.list_rfqs()
    quotes = store.list_quotes()

    open_rfqs = sum(1 for r in rfqs if r["status"] == "new")
    awaiting_review = sum(1 for r in rfqs if r["status"] == "analyzed")
    quotes_sent = sum(1 for q in quotes if q["status"] == "sent")

    turnarounds = []
    for q in quotes:
        rfq = store.get_rfq(q["rfq_id"])
        if not rfq:
            continue
        received = datetime.fromisoformat(rfq["received_at"])
        created = datetime.fromisoformat(q["created_at"])
        turnarounds.append((created - received).total_seconds() / 86400)

    avg_turnaround_days = round(sum(turnarounds) / len(turnarounds), 1) if turnarounds else None

    recent_rfqs = sorted(rfqs, key=lambda r: r["received_at"], reverse=True)[:5]
    recent = []
    for r in recent_rfqs:
        customer = store.get_customer(r["customer_id"])
        recent.append(
            {
                "id": r["id"],
                "subject": r["subject"],
                "customer_name": customer["name"] if customer else "Unknown",
                "received_at": r["received_at"],
                "status": r["status"],
            }
        )

    return {
        "open_rfqs": open_rfqs,
        "awaiting_review": awaiting_review,
        "quotes_sent": quotes_sent,
        "avg_turnaround_days": avg_turnaround_days,
        "recent_rfqs": recent,
    }
