import math


def discount_profit(selling_price: float, cost_price: float, discount_pct: float) -> dict:
    discount_amount = round(selling_price * discount_pct / 100, 2)
    final_price = round(selling_price - discount_amount, 2)
    profit_per_unit = round(final_price - cost_price, 2)
    return {
        "original_selling_price": round(selling_price, 2),
        "discount_amount": discount_amount,
        "final_selling_price": final_price,
        "product_cost": round(cost_price, 2),
        "profit_per_unit": profit_per_unit,
    }


def campaign_estimate(product, discount_pct: float, expected_units: int) -> tuple[float, float]:
    profit = discount_profit(product.selling_price, product.cost_price, discount_pct)
    revenue = profit["final_selling_price"] * expected_units
    profit_total = profit["profit_per_unit"] * expected_units
    return round(revenue, 2), round(profit_total, 2)


def safe_discount(product, requested_discount: float) -> float:
    if product.selling_price <= 0:
        return 0
    max_discount = max(0, (product.selling_price - product.cost_price) / product.selling_price * 100)
    return round(min(requested_discount, max_discount), 1)


def stock_status(stock: int) -> str:
    if stock <= 20:
        return "Critical"
    if stock <= 50:
        return "Low Stock"
    if stock >= 400:
        return "Excess Stock"
    return "Healthy"


def round_units(value: float) -> int:
    return max(0, math.ceil(value))
