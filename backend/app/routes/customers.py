from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import Customer, User
from ..schemas import CustomerOut, SegmentationResponse
from ..services.customer_segmentation import assign_segments, segment_statistics
from ..services.authentication import require_roles

router = APIRouter(prefix="/api/customers", tags=["Customers"])
admin_only = require_roles("admin")


@router.get("", response_model=list[CustomerOut], summary="List retail customers")
def list_customers(_admin: User = Depends(admin_only), db: Session = Depends(get_db)):
    return db.query(Customer).order_by(Customer.name).all()


@router.get("/segments", response_model=SegmentationResponse, summary="Analyze customer segments")
def customer_segments(_admin: User = Depends(admin_only), db: Session = Depends(get_db)):
    method, customer_count = assign_segments(db)
    db.commit()
    return {
        "method": method,
        "customer_count": customer_count,
        "segments": segment_statistics(db),
    }


@router.get("/{customer_id}", response_model=CustomerOut, summary="Get one customer")
def get_customer(customer_id: str, _admin: User = Depends(admin_only), db: Session = Depends(get_db)):
    customer = db.get(Customer, customer_id)
    if not customer:
        from fastapi import HTTPException
        raise HTTPException(status_code=404, detail="Customer not found")
    return customer
