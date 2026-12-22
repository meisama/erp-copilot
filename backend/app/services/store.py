import json
import os
from typing import Optional

DATA_DIR = os.path.join(os.path.dirname(__file__), "..", "data")


def _load(name: str) -> list[dict]:
    with open(os.path.join(DATA_DIR, name)) as f:
        return json.load(f)


_rfqs: list[dict] = _load("rfqs.json")
_catalog: list[dict] = _load("catalog.json")
_customers: list[dict] = _load("customers.json")
_quotes: list[dict] = _load("quotes.json")


def list_rfqs() -> list[dict]:
    return _rfqs


def get_rfq(rfq_id: str) -> Optional[dict]:
    return next((r for r in _rfqs if r["id"] == rfq_id), None)


def update_rfq(rfq_id: str, **fields) -> Optional[dict]:
    rfq = get_rfq(rfq_id)
    if rfq is None:
        return None
    rfq.update(fields)
    return rfq


def list_catalog() -> list[dict]:
    return _catalog


def list_customers() -> list[dict]:
    return _customers


def get_customer(customer_id: str) -> Optional[dict]:
    return next((c for c in _customers if c["id"] == customer_id), None)


def list_quotes() -> list[dict]:
    return _quotes


def get_quote(quote_id: str) -> Optional[dict]:
    return next((q for q in _quotes if q["id"] == quote_id), None)


def get_quote_by_rfq(rfq_id: str) -> Optional[dict]:
    return next((q for q in _quotes if q["rfq_id"] == rfq_id), None)


def add_quote(quote: dict) -> dict:
    _quotes.append(quote)
    return quote


def next_quote_id() -> str:
    return f"q-{len(_quotes) + 1:03d}"
