from fastapi import APIRouter, HTTPException

from app.services import store

router = APIRouter(prefix="/api/customers", tags=["customers"])


@router.get("")
def list_customers():
    customers = store.list_customers()
    rfqs = store.list_rfqs()
    result = []
    for c in customers:
        c_rfqs = [r for r in rfqs if r["customer_id"] == c["id"]]
        result.append({**c, "rfq_count": len(c_rfqs)})
    return result


@router.get("/{customer_id}")
def get_customer(customer_id: str):
    customer = store.get_customer(customer_id)
    if customer is None:
        raise HTTPException(status_code=404, detail="Customer not found")
    rfqs = [r for r in store.list_rfqs() if r["customer_id"] == customer_id]
    return {**customer, "rfqs": rfqs}
