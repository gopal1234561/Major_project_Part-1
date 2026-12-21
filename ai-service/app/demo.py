"""Deterministic planning exercises for offline demos. No inferred market data."""


def example(section, state):
    s = state["startup"]
    audience = s["market"] or "your first potential customers"
    area = s["location"] or "one local community"
    product = s["product"] or s["idea"][:120]
    product = product[:1].lower() + product[1:] if product.startswith(('A ', 'An ', 'The ')) else product
    platform = any(word in (s["idea"] + " " + s["model"]).lower()
                   for word in ("marketplace", "commission", "connect buyers", "sell directly"))
    channel = "supplier introductions and buyer referrals" if platform else "personal introductions and targeted demos"
    business = s["model"] or ("Commission per completed order" if platform else "Paid pilot with optional renewal")
    goal = s["goal"] or "secure three paid pilots"
    scope = f"Keep total spending within {s['budget']}." if s["budget"] else "Set a spending cap before launch."
    if section == "market_research":
        return dict(
            overview=f"Start with {audience} in {area}. Find out how they handle the problem today, then show them your idea — {product}.",
            customers=f"Recruit five members of this group who have recently paid for a workaround — {audience}.",
            competitors=["Ask which existing provider they would switch from and why.",
                         "Compare the effort of doing the task manually with the effort of adopting the pilot."],
            opportunities=[f"Reach the first users through {channel}.",
                           "Offer to handle one costly or repetitive step for them."],
            risks=["Interest may disappear at checkout.", "Manual support could cost more than the first sale."],
            evidence_ids=[])
    if section == "pricing_strategy":
        return dict(
            model=business, rationale=f"Test willingness to pay before expanding. {scope}",
            tiers=[dict(name="Pilot", price="Quote at cost", offer="One assisted trial with a measurable outcome."),
                   dict(name="Repeat", price="Test a 20% markup", offer="Repeat the same service with a defined support limit.")],
            experiment=f"Ask five people from {audience} for a real commitment. Record acceptances, objections and delivery cost.",
            evidence_ids=[])
    if section == "lean_canvas":
        return dict(problem="Identify the most expensive step in the customer's current routine.",
                    customer_segments=f"{audience} in {area}",
                    unique_value_proposition="Demonstrate time or cost saved on the first successful use.",
                    solution=product, channels=channel.capitalize(),
                    revenue_streams=state["pricing_strategy"]["model"],
                    cost_structure=f"Track staff time, hosting and acquisition spend. {scope}",
                    key_metrics="Paid conversions, cost per delivery and repeat use.",
                    unfair_advantage="Unproven. Test whether exclusive partnerships improve retention.")
    if section == "go_to_market":
        return dict(
            validation=dict(objective="Confirm a repeated problem", action=f"Interview five potential customers in {area}.", metric="Three describe the same pain"),
            launch=dict(objective="Deliver the first outcome", action=f"Run a manual trial of {product}.", metric="Three completed trials"),
            acquisition=dict(objective="Find a repeatable channel", action=f"Try {channel}. Track the cost of each signup.", metric="Cost per paying customer"),
            growth=dict(objective="Test repeat demand", action="Ask each pilot customer to renew or refer a peer.", metric="Renewal and referral rates"))
    return dict(
        executive_summary=f"Test {product[:120]} with {audience[:100]} in {area[:100]}. Use {business[:110].lower()} as the first pricing hypothesis. First goal — {goal.rstrip('.')}.",
        assumptions_to_check=["Can customers switch from their current solution?", "Will repeat sales cover acquisition and delivery costs?"],
        next_steps=[f"Recruit five interviewees through {channel}.", state["pricing_strategy"]["experiment"],
                    f"Review actual payments and costs after the pilot. {scope}"])
