from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import Product, User
from ..schemas import ForecastOut
from ..services.authentication import ensure_store_access, require_roles
from ..services.demand_forecasting import forecast_product

router = APIRouter(prefix="/api/forecast", tags=["Demand forecasting"])
ALLOWED_HORIZONS = {7, 15, 30}
forecast_roles = require_roles("admin", "store_manager")


def validate_horizon(days: int) -> int:
    if days not in ALLOWED_HORIZONS:
        raise HTTPException(status_code=422, detail="Forecast days must be one of 7, 15, or 30")
    return days


@router.get("", response_model=list[ForecastOut], summary="Forecast demand for all products")
def forecast_all(
    days: int = Query(default=30, ge=1, le=90, description="Forecast horizon in days: 7, 15, or 30"),
    user: User = Depends(forecast_roles),
    db: Session = Depends(get_db),
):
    validate_horizon(days)
    query = db.query(Product)
    if user.role != "admin":
        query = query.filter(Product.region == user.store_id)
    return [
        forecast_product(db, product, days)
        for product in query.order_by(Product.name).all()
    ]


@router.get("/{product_id}", response_model=ForecastOut, summary="Forecast demand for one product")
def forecast_one(
    product_id: str,
    days: int = Query(default=30, ge=1, le=90, description="Forecast horizon in days: 7, 15, or 30"),
    user: User = Depends(forecast_roles),
    db: Session = Depends(get_db),
):
    validate_horizon(days)
    product = db.get(Product, product_id)
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    ensure_store_access(user, product.region)
    return forecast_product(db, product, days)
