from sqlalchemy import func
from sqlalchemy.orm import Session

from ..models import Campaign, Customer, Product, Recommendation, Transaction
from .profit_analysis import campaign_estimate, safe_discount, stock_status


def generate_recommendations(db: Session, region: str | None = None) -> list[Recommendation]:
    products_query = db.query(Product)
    customers_query = db.query(Customer)
    campaign_query = db.query(Campaign).join(Product, Product.id == Campaign.product_id)
    if region is not None:
        products_query = products_query.filter(Product.region == region)
        customers_query = customers_query.filter(Customer.region == region)
        campaign_query = campaign_query.filter(Product.region == region)
        product_ids = [product.id for product in products_query.all()]
        if product_ids:
            db.query(Recommendation).filter(Recommendation.product_id.in_(product_ids)).delete(synchronize_session=False)
    else:
        db.query(Recommendation).delete(synchronize_session=False)
    products = products_query.all()
    customers = customers_query.all()
    campaigns = campaign_query.all()
    regional_rows = db.query(
        Transaction.product_id,
        Customer.region,
        func.sum(Transaction.quantity).label("units"),
    ).join(Customer, Customer.id == Transaction.customer_id).group_by(
        Transaction.product_id, Customer.region
    ).all()
    regional_sales = {(product_id, region): int(units) for product_id, region, units in regional_rows}
    total_sales_by_product = {}
    for (product_id, _region), units in regional_sales.items():
        total_sales_by_product[product_id] = total_sales_by_product.get(product_id, 0) + units
    recent_by_segment = {}
    completed_profit_by_segment = {}
    for campaign in campaigns:
        if campaign.status in ("Active", "Completed"):
            recent_by_segment[campaign.target_segment] = recent_by_segment.get(campaign.target_segment, 0) + 1
        if campaign.status == "Completed":
            completed_profit_by_segment.setdefault(campaign.target_segment, []).append(campaign.estimated_profit)

    generated = []
    for product in products:
        status = stock_status(product.available_stock)
        relevant = [customer for customer in customers if customer.preferred_category == product.category]
        segment_counts = {}
        for customer in relevant:
            segment_counts[customer.segment] = segment_counts.get(customer.segment, 0) + 1
        target_segment = max(segment_counts, key=segment_counts.get) if segment_counts else "Frequent Buyers"
        campaign_pressure = recent_by_segment.get(target_segment, 0)
        region_units = regional_sales.get((product.id, product.region), 0)
        product_region_total = total_sales_by_product.get(product.id, 0)
        region_share = region_units / product_region_total if product_region_total else 0
        regional_factor = 1.1 if region_share >= 0.5 else 0.9 if region_share > 0 else 0.8
        past_profits = completed_profit_by_segment.get(target_segment, [])
        campaign_factor = 1.05 if past_profits and sum(past_profits) / len(past_profits) > 0 else 0.85 if past_profits else 1.0
        if past_profits:
            campaign_note = (
                f" Completed campaign estimates for {target_segment} averaged "
                f"₹{sum(past_profits) / len(past_profits):,.0f} profit; used as an indicative signal."
            )
        else:
            campaign_note = f" No completed-campaign estimate is available for {target_segment}."
        if product_region_total:
            regional_note = (
                f" Regional history: {region_units} of {product_region_total} recorded units were in "
                f"{product.region}."
            )
        else:
            regional_note = f" No transaction history is recorded for {product.region}; a conservative regional baseline was used."
        margin_pct = max(0, product.profit_margin)

        if status in ("Critical", "Low Stock"):
            decision, priority, requested_discount = "Restock First", "High", 0
            objective = "Protect availability and replenish before promotion"
            risk = "Stockout risk is elevated; discounts may accelerate lost-sales exposure."
            explanation = (
                f"Only {product.available_stock} units are available and demand is {product.demand_level.lower()}. "
                f"Avoid promotional demand until replenishment protects service levels.{regional_note}{campaign_note}"
            )
            target_segment = "Frequent Buyers"
            uplift = 0
        elif status == "Excess Stock" and product.demand_level in ("Low", "Medium") and margin_pct >= 8:
            decision, priority = "Promote", "High"
            requested_discount = min(15, max(5, margin_pct * 0.4))
            objective = "Move excess inventory with a targeted offer"
            risk = "Discounting may reduce full-price sales; monitor sell-through and margin."
            explanation = (
                f"{product.available_stock} units are available, stock is classified as excess, and demand is "
                f"{product.demand_level.lower()}. A focused {target_segment.lower()} offer can improve stock movement."
                f"{regional_note}{campaign_note}"
            )
            uplift = max(1, int(product.historical_sales * (0.25 if campaign_pressure < 2 else 0.15) * regional_factor * campaign_factor))
        elif product.demand_level == "High" and margin_pct >= 10 and status == "Healthy":
            decision, priority, requested_discount = "Limited Promotion", "Medium", min(5, margin_pct * 0.2)
            objective = "Reward relevant customers without overstimulating demand"
            risk = "Demand is already strong; a broad discount could compress profitable full-price sales."
            explanation = (
                f"Demand is high and inventory is healthy. Use a small targeted offer for {target_segment.lower()} "
                f"rather than a broad discount.{regional_note}{campaign_note}"
            )
            uplift = max(1, int(product.historical_sales * 0.08 * regional_factor * campaign_factor))
        elif margin_pct < 5:
            decision, priority, requested_discount = "Avoid Promotion", "Medium", 0
            objective = "Protect unit economics"
            risk = "Very thin margin leaves little room for discounting."
            explanation = f"The available margin is too thin to support a safe discount without risking negative per-unit profit.{regional_note}{campaign_note}"
            uplift = 0
        else:
            decision, priority, requested_discount = "Limited Promotion", "Low", min(3, margin_pct * 0.12)
            objective = "Test a small targeted offer"
            risk = "Low expected uplift; review results before increasing campaign reach."
            explanation = (
                f"Stock and demand are reasonably balanced. A low-cost test can target {target_segment.lower()} "
                f"without a deep price cut.{regional_note}{campaign_note}"
            )
            uplift = max(1, int(product.historical_sales * 0.04 * regional_factor * campaign_factor))

        if requested_discount and campaign_pressure >= 2:
            requested_discount *= 0.75
        discount = safe_discount(product, requested_discount)
        estimated_revenue, estimated_profit = campaign_estimate(product, discount, uplift)
        row = Recommendation(
            product_id=product.id,
            product_name=product.name,
            category=product.category,
            current_stock=product.available_stock,
            profit_margin=product.profit_margin,
            demand_level=product.demand_level,
            decision=decision,
            priority=priority,
            target_segment=target_segment,
            recommended_discount=discount,
            promotion_objective=objective,
            expected_sales_impact=uplift,
            estimated_revenue=estimated_revenue,
            estimated_profit_impact=estimated_profit,
            operational_risk=risk,
            explanation=explanation,
            method="Rule-based demo estimate using inventory, demand, regional transactions, segment fit, margins, and prior campaign estimates; not a trained AI model",
        )
        db.add(row)
        generated.append(row)
    db.commit()
    for row in generated:
        db.refresh(row)
    return generated
