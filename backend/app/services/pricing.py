def validate_bom_against_catalog(
    bom: list[dict], catalog: list[dict], overwrite_cost: bool = True
) -> tuple[list[dict], list[str]]:
    """Drop any part_no that doesn't actually exist in the catalog rather than silently
    pricing a hallucinated/invented part, and always backfill name from the catalog entry.

    overwrite_cost=True (the AI draft/revise path) also overwrites unit_cost with the
    authoritative catalog value - never trust a cost echoed back by the model.
    overwrite_cost=False (manual engineer edits) leaves unit_cost as entered, since
    engineers are expected to negotiate/override per-line pricing."""
    by_part_no = {item["part_no"]: item for item in catalog}
    validated = []
    notes = []
    for line in bom:
        part = by_part_no.get(line["part_no"])
        if part is None:
            notes.append(f"Unknown part '{line['part_no']}' - removed from BOM.")
            continue
        entry = {**line, "name": part["name"]}
        if overwrite_cost:
            entry["unit_cost"] = part["unit_cost"]
        validated.append(entry)
    return validated, notes


def compute_quote_totals(
    bom: list[dict],
    labor_cost_per_unit: float,
    margin_pct: float,
    order_quantity: int,
    discount_pct: float = 0,
) -> dict:
    """margin_pct is a true gross margin (fraction of the final price), not a cost
    markup: list_total = subtotal / (1 - margin/100). A markup formula (subtotal * (1 +
    margin/100)) quietly understates the real margin - e.g. a 22% markup is only an
    ~18% margin. Clamp below 100 so a bad margin value can't divide by zero/negative.

    discount_pct is a commercial concession applied on top of list_total to produce the
    final customer-facing total. Clamped to 0-20 so it can't flip the price negative or
    exceed the max discount a rep is allowed to grant without a separate approval step."""
    material_cost_per_unit = round(sum(line["qty"] * line["unit_cost"] for line in bom), 2)
    per_unit = material_cost_per_unit + labor_cost_per_unit
    subtotal = round(per_unit * order_quantity, 2)
    safe_margin = min(max(margin_pct, 0), 95)
    list_total = round(subtotal / (1 - safe_margin / 100), 2)
    safe_discount = min(max(discount_pct, 0), 20)
    total = round(list_total * (1 - safe_discount / 100), 2)
    return {
        "material_cost_per_unit": material_cost_per_unit,
        "subtotal": subtotal,
        "list_total": list_total,
        "total": total,
    }
