from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import Product, Recommendation, User
from ..schemas import RecommendationOut
from ..services.authentication import require_roles
from ..services.recommendation_engine import generate_recommendations as build_recommendations

router = APIRouter(prefix="/api/recommendations", tags=["Recommendations"])
recommendation_roles = require_roles("admin", "store_manager", "inventory_staff")


@router.get("", response_model=list[RecommendationOut], summary="List latest promotion recommendations")
def list_recommendations(user: User = Depends(recommendation_roles), db: Session = Depends(get_db)):
    query = db.query(Recommendation)
    if user.role != "admin":
        query = query.join(Product, Product.id == Recommendation.product_id).filter(Product.region == user.store_id)
    return query.order_by(
        Recommendation.priority.desc(),
        Recommendation.id,
    ).all()


@router.post("/generate", response_model=list[RecommendationOut], summary="Generate explainable promotion recommendations")
def create_recommendations(user: User = Depends(recommendation_roles), db: Session = Depends(get_db)):
    return build_recommendations(db, None if user.role == "admin" else user.store_id)
