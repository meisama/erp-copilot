from typing import Literal, Optional
from pydantic import BaseModel


class Customer(BaseModel):
    id: str
    name: str
    contact_name: str
    email: str
    phone: str
    city: str
    country: str
    industry: str
    notes: str = ""


class PartCatalogItem(BaseModel):
    part_no: str
    name: str
    category: str
    spec: str
    unit_cost: float
    lead_time_days: int


class Requirement(BaseModel):
    parameter: str
    value: str
    unit: str = ""
    source: Literal["email", "drawing"]
    evidence: str = ""
    confidence: float
    note: str = ""


class RfqAnalysis(BaseModel):
    summary: str
    items: list[Requirement]


class Rfq(BaseModel):
    id: str
    customer_id: str
    subject: str
    received_at: str
    due_by: str
    email_from: str
    email_body: str
    attachment: Optional[str] = None
    attachment_label: Optional[str] = None
    quantity: int
    status: Literal["new", "analyzed", "draft", "sent"] = "new"
    analysis: Optional[RfqAnalysis] = None
    quote_id: Optional[str] = None


class BomLine(BaseModel):
    part_no: str
    name: str
    qty: int
    unit_cost: float
    rationale: str = ""

    @property
    def line_total(self) -> float:
        return round(self.qty * self.unit_cost, 2)


class Quote(BaseModel):
    id: str
    rfq_id: str
    created_at: str
    bom: list[BomLine]
    labor_cost_per_unit: float
    margin_pct: float
    discount_pct: float = 0
    lead_time_weeks: int
    ai_notes: list[str] = []
    customer_email_draft: str = ""
    order_quantity: int
    material_cost_per_unit: float
    subtotal: float
    list_total: float
    total: float
    status: Literal["draft", "sent"] = "draft"
