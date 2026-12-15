from datetime import date

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import Campaign, Customer, Product, User
from ..services.authentication import require_roles

router = APIRouter(prefix="/api/customer", tags=["Customer portal"])
customer_only = require_roles("customer")


@router.get("/dashboard", summary="Get the authenticated customer's profile and personalized offers")
def customer_dashboard(
    user: User = Depends(customer_only),
    db: Session = Depends(get_db),
):
    customer = db.get(Customer, user.customer_id) if user.customer_id else None
    if not customer:
        raise HTTPException(status_code=404, detail="Customer profile not found")

    today = date.today()
    campaigns = (
        db.query(Campaign, Product)
        .join(Product, Product.id == Campaign.product_id)
        .filter(
            Campaign.target_segment == customer.segment,
            Campaign.status.in_(("Approved", "Active")),
            Campaign.start_date <= today,
            Campaign.end_date >= today,
            Product.available_stock > 0,
        )
        .order_by(Campaign.discount_pct.desc())
        .all()
    )
    products = (
        db.query(Product)
        .filter(
            Product.category == customer.preferred_category,
            Product.available_stock > 0,
        )
        .order_by(Product.demand_level.desc(), Product.name)
        .limit(6)
        .all()
    )
    return {
        "profile": {
            "id": customer.id,
            "name": customer.name,
            "segment": customer.segment,
            "preferred_category": customer.preferred_category,
            "region": customer.region,
            "total_purchases": customer.total_purchases,
            "avg_spending": customer.avg_spending,
            "purchase_frequency": customer.purchase_frequency,
        },
        "offers": [{
            "id": campaign.id,
            "name": campaign.name,
            "product_name": product.name,
            "category": product.category,
            "discount_pct": campaign.discount_pct,
            "end_date": campaign.end_date,
            "estimated_revenue": campaign.estimated_revenue,
        } for campaign, product in campaigns],
        "recommended_products": [{
            "id": product.id,
            "name": product.name,
            "category": product.category,
            "price": product.selling_price,
            "stock_available": product.available_stock,
        } for product in products],
    }
