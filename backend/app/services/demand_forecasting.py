from collections import defaultdict
from datetime import date, timedelta

import numpy as np
import pandas as pd
from sklearn.linear_model import LinearRegression
from sqlalchemy.orm import Session

from ..models import Product, Transaction
from .profit_analysis import stock_status


def forecast_product(db: Session, product: Product, days: int) -> dict:
    rows = db.query(Transaction).filter(Transaction.product_id == product.id).all()
    daily = defaultdict(int)
    for row in rows:
        daily[row.purchase_date] += row.quantity

    today = date.today()
    start = today - timedelta(days=29)
    series_dates = [start + timedelta(days=index) for index in range(30)]
    values = np.array([daily.get(day, 0) for day in series_dates], dtype=float)
    if values.sum() > 0 and np.count_nonzero(values) >= 3:
        frame = pd.DataFrame({"day": np.arange(len(values)), "units": values})
        model = LinearRegression().fit(frame[["day"]], frame["units"])
        future_x = np.arange(len(values), len(values) + days).reshape(-1, 1)
        predicted = max(0, int(round(float(np.maximum(model.predict(future_x), 0).sum()))))
        method = "Scikit-learn linear trend baseline from 30 days of transactions"
    else:
        daily_baseline = max(product.historical_sales / 30, product.available_stock * 0.02, 1)
        demand_factor = {"Low": 0.75, "Medium": 1.0, "High": 1.25}.get(product.demand_level, 1.0)
        predicted = max(1, int(round(daily_baseline * days * demand_factor)))
        method = "Transparent historical-sales and demand-level baseline (limited transaction history)"

    recent = values[-14:].sum()
    previous = values[-28:-14].sum()
    trend = "Up" if recent > previous * 1.05 else "Down" if recent < previous * 0.95 else "Stable"
    status = stock_status(product.available_stock)
    risk = "High" if predicted >= product.available_stock else "Medium" if predicted >= product.available_stock * 0.65 else "Low"
    if status in ("Critical", "Low Stock") or predicted > product.available_stock:
        action = "Restock soon"
    elif status == "Excess Stock":
        action = "Promote / reduce replenishment"
    else:
        action = "Maintain current stock"
    return {
        "product_id": product.id,
        "product_name": product.name,
        "historical_sales": int(sum(daily.get(day, 0) for day in series_dates)),
        "predicted_demand": predicted,
        "demand_trend": trend,
        "current_stock": product.available_stock,
        "stockout_risk": risk,
        "suggested_inventory_action": action,
        "forecast_days": days,
        "method": method,
    }
