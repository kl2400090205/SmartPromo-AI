from datetime import date, timedelta

import pandas as pd
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import Campaign, Customer, Product, Transaction, User
from ..schemas import DashboardOut
from ..services.authentication import require_roles
from ..services.customer_segmentation import segment_statistics
from ..services.profit_analysis import stock_status

router = APIRouter(prefix="/api", tags=["Dashboard"])


@router.get("/dashboard", response_model=DashboardOut, summary="Get store performance overview")
def get_dashboard(
    months: int = Query(default=6, description="Sales trend window in months: 6 or 12"),
    user: User = Depends(require_roles("admin", "store_manager")),
    db: Session = Depends(get_db),
):
    if months not in (6, 12):
        raise HTTPException(status_code=422, detail="Sales trend months must be 6 or 12")
    products_query = db.query(Product)
    customers_query = db.query(Customer)
    campaign_query = db.query(Campaign).join(Product, Product.id == Campaign.product_id)
    transaction_query = db.query(Transaction).join(Product, Product.id == Transaction.product_id)
    if user.role != "admin":
        products_query = products_query.filter(Product.region == user.store_id)
        customers_query = customers_query.filter(Customer.region == user.store_id)
        campaign_query = campaign_query.filter(Product.region == user.store_id)
        transaction_query = transaction_query.filter(Product.region == user.store_id)

    products = products_query.all()
    customers = customers_query.all()
    campaigns = campaign_query.all()
    transactions = transaction_query.all()

    distribution = {key: 0 for key in ("Healthy", "Low Stock", "Excess Stock", "Critical")}
    for product in products:
        distribution[stock_status(product.available_stock)] += 1

    today = date.today()
    month_start = today.replace(day=1)
    active_start = today - timedelta(days=30)
    active_customer_ids = {
        row.customer_id for row in transactions if row.purchase_date >= active_start
    }
    monthly_revenue = sum(
        row.total_amount for row in transactions if row.purchase_date >= month_start
    )

    first_month = today.year * 12 + today.month - months
    recent_start = date(first_month // 12, first_month % 12 + 1, 1)
    recent = [row for row in transactions if row.purchase_date >= recent_start]
    product_names = {product.id: product.name for product in products}
    if recent:
        frame = pd.DataFrame([{
            "date": row.purchase_date,
            "revenue": row.total_amount,
            "product_id": row.product_id,
            "quantity": row.quantity,
        } for row in recent])
        frame["month"] = pd.to_datetime(frame["date"]).dt.to_period("M")
        grouped = frame.groupby("month").agg(revenue=("revenue", "sum"), orders=("revenue", "count")).reset_index()
        sales_trends = [{
            "month": item.month.strftime("%b"),
            "revenue": round(float(item.revenue), 2),
            "orders": int(item.orders),
        } for item in grouped.itertuples(index=False)]
        tops = frame.groupby("product_id")["quantity"].sum().sort_values(ascending=False).head(5)
        top_selling = [{"name": product_names.get(product_id, product_id), "value": int(quantity)} for product_id, quantity in tops.items()]
    else:
        sales_trends = []
        top_selling = []

    return {
        "total_products": len(products),
        "total_customers": len(customers),
        "active_customers": len(active_customer_ids),
        "monthly_revenue": round(monthly_revenue, 2),
        "low_stock_products": distribution["Low Stock"] + distribution["Critical"],
        "excess_inventory": distribution["Excess Stock"],
        "active_campaigns": sum(campaign.status == "Active" for campaign in campaigns),
        "inventory_distribution": distribution,
        "sales_trends": sales_trends,
        "top_selling_products": top_selling,
        "customer_segment_distribution": segment_statistics(
            db, customers, None if user.role == "admin" else user.store_id
        ),
        "demo_estimates": True,
    }
