from typing import Literal

from pydantic import BaseModel, Field


class RequirementItem(BaseModel):
    parameter: str = Field(
        description="Name of the technical parameter, e.g. 'Output torque'.")
    value: str = Field(
        description="The value as stated or shown, e.g. '450' or '25 h7'.")
    unit: str = Field(
        default="", description="Unit of measure if applicable, e.g. 'Nm', 'mm'. Empty string if none.")
    source: Literal["email", "drawing"] = Field(
        description="Where this value was found.")
    evidence: str = Field(
        description=(
            "At most 5 words: a short verbatim fragment supporting this value, or - for a drawing - a terse "
            "location (e.g. 'front view dim', 'notes block'). Not a full sentence."
        )
    )
    confidence: float = Field(
        ge=0, le=1, description="Confidence from 0 to 1 that this extracted value is correct.")
    note: str = Field(
        default="", description="Ambiguity or missing info worth flagging. Empty string if none.")


class RequirementsResult(BaseModel):
    summary: str = Field(
        description="One or two sentence plain-language summary of what the customer is asking for.")
    items: list[RequirementItem] = Field(
        description="At most 12 consolidated, decision-relevant items - not an exhaustive dimension-by-dimension dump."
    )


class BomLineDraft(BaseModel):
    part_no: str = Field(
        description="Must match a part_no from the provided catalog.")
    name: str
    qty: int = Field(
        description="Quantity of this part needed per single unit.")
    unit_cost: float = Field(
        description="Unit cost copied verbatim from the catalog entry.")
    rationale: str = Field(
        description="Why this part was selected, referencing the requirement it satisfies.")


class QuoteDraftResult(BaseModel):
    bom: list[BomLineDraft] = Field(
        description="Bill of materials for ONE unit (per-unit quantities), chosen from the provided catalog only."
    )
    labor_cost_per_unit: float = Field(
        description="Estimated assembly/test labor cost per unit in EUR.")
    margin_pct: float = Field(
        description=(
            "Recommended gross margin as a % of the final price (not a markup on cost), e.g. 22 means "
            "margin is 22% of price. Typical range 15-30."
        )
    )
    lead_time_weeks: int = Field(
        description="Estimated lead time in weeks for the full order.")
    ai_notes: list[str] = Field(
        description="Risk flags, assumptions, or items that need engineering review before the quote is sent."
    )
    customer_email_draft: str = Field(
        description=(
            "A clear, professional email to the customer's contact person (name from the RFQ signature), "
            "120-200 words, in the same language as the RFQ. Structure: "
            "1) one line thanking them and referencing their request; "
            "2) 'What we understood:' 2-4 bullets with the key requirements and their values/units; "
            "3) 'Our proposal:' 1-2 sentences naming the proposed configuration (main part and key specs) "
            "and why it fits their requirements; "
            "4) the lead time in weeks, and that full pricing is in the attached quote (state no prices); "
            "5) 'Please confirm:' up to 3 bullets with open questions or assumptions; "
            "6) one line with the next step. Use '- ' for bullets. "
            "End with '[Your name]' on its own line - nothing after it."
        )
    )
