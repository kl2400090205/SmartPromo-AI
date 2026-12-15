from uuid import uuid4

from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import Campaign, Product, User
from ..schemas import CampaignCreate, CampaignOut, CampaignStatusUpdate, CampaignUpdate
from ..services.authentication import ensure_store_access, require_roles
from ..services.profit_analysis import campaign_estimate, safe_discount

router = APIRouter(prefix="/api/campaigns", tags=["Campaigns"])
campaign_roles = require_roles("admin", "store_manager")
admin_only = require_roles("admin")

ALLOWED_TRANSITIONS = {
    "Pending": {"Approved", "Rejected"},
    "Approved": {"Active", "Rejected"},
    "Active": {"Completed"},
    "Rejected": set(),
    "Completed": set(),
}


def campaign_response(db: Session, campaign: Campaign) -> dict:
    product = db.get(Product, campaign.product_id)
    return {
        "id": campaign.id,
        "name": campaign.name,
        "product_id": campaign.product_id,
        "product_name": product.name if product else "Deleted product",
        "target_segment": campaign.target_segment,
        "discount_pct": campaign.discount_pct,
        "start_date": campaign.start_date,
        "end_date": campaign.end_date,
        "status": campaign.status,
        "estimated_revenue": campaign.estimated_revenue,
        "estimated_profit": campaign.estimated_profit,
    }


def find_campaign(db: Session, campaign_id: str, user: User) -> Campaign:
    campaign = db.get(Campaign, campaign_id)
    if not campaign:
        raise HTTPException(status_code=404, detail="Campaign not found")
    product = db.get(Product, campaign.product_id)
    if product:
        ensure_store_access(user, product.region)
    return campaign


def apply_campaign(db: Session, campaign: Campaign, payload: CampaignCreate, user: User) -> None:
    product = db.get(Product, payload.product_id)
    if not product:
        raise HTTPException(status_code=404, detail="Campaign product not found")
    ensure_store_access(user, product.region)
    safe = safe_discount(product, payload.discount_pct)
    if payload.discount_pct > safe + 0.001:
        raise HTTPException(
            status_code=422,
            detail=f"Discount exceeds the safe margin limit of {safe:.1f}%",
        )
    duration = max(1, (payload.end_date - payload.start_date).days + 1)
    baseline = max(1, round(product.historical_sales * duration / 180))
    expected_units = max(1, round(baseline * (1 + payload.discount_pct / 100)))
    revenue, profit = campaign_estimate(product, payload.discount_pct, expected_units)
    campaign.name = payload.name.strip()
    campaign.product_id = product.id
    campaign.target_segment = payload.target_segment
    campaign.discount_pct = payload.discount_pct
    campaign.start_date = payload.start_date
    campaign.end_date = payload.end_date
    campaign.estimated_revenue = revenue
    campaign.estimated_profit = profit


@router.get("", response_model=list[CampaignOut], summary="List promotional campaigns")
def list_campaigns(user: User = Depends(campaign_roles), db: Session = Depends(get_db)):
    query = db.query(Campaign).join(Product, Product.id == Campaign.product_id)
    if user.role != "admin":
        query = query.filter(Product.region == user.store_id)
    return [campaign_response(db, campaign) for campaign in query.order_by(Campaign.start_date.desc()).all()]


@router.post("", response_model=CampaignOut, status_code=status.HTTP_201_CREATED, summary="Create a campaign")
def create_campaign(payload: CampaignCreate, user: User = Depends(campaign_roles), db: Session = Depends(get_db)):
    campaign = Campaign(id=f"CMP-{uuid4().hex[:8].upper()}", status="Pending")
    apply_campaign(db, campaign, payload, user)
    db.add(campaign)
    db.commit()
    db.refresh(campaign)
    return campaign_response(db, campaign)


@router.get("/{campaign_id}", response_model=CampaignOut, summary="Get one campaign")
def get_campaign(campaign_id: str, user: User = Depends(campaign_roles), db: Session = Depends(get_db)):
    return campaign_response(db, find_campaign(db, campaign_id, user))


@router.put("/{campaign_id}", response_model=CampaignOut, summary="Update campaign details")
def update_campaign(campaign_id: str, payload: CampaignUpdate, user: User = Depends(campaign_roles), db: Session = Depends(get_db)):
    campaign = find_campaign(db, campaign_id, user)
    if campaign.status in ("Rejected", "Completed"):
        raise HTTPException(status_code=409, detail=f"Campaign in {campaign.status} status cannot be edited")
    if user.role != "admin" and campaign.status != "Pending":
        raise HTTPException(status_code=403, detail="Store managers can only edit pending campaigns")
    apply_campaign(db, campaign, payload, user)
    db.commit()
    db.refresh(campaign)
    return campaign_response(db, campaign)


@router.patch("/{campaign_id}/status", response_model=CampaignOut, summary="Change campaign status")
def update_campaign_status(campaign_id: str, payload: CampaignStatusUpdate, _admin: User = Depends(admin_only), db: Session = Depends(get_db)):
    campaign = find_campaign(db, campaign_id, _admin)
    if payload.status not in ALLOWED_TRANSITIONS.get(campaign.status, set()):
        raise HTTPException(
            status_code=409,
            detail=f"Invalid campaign status transition: {campaign.status} to {payload.status}",
        )
    campaign.status = payload.status
    db.commit()
    db.refresh(campaign)
    return campaign_response(db, campaign)


@router.delete("/{campaign_id}", status_code=status.HTTP_204_NO_CONTENT, summary="Delete a campaign")
def delete_campaign(campaign_id: str, user: User = Depends(campaign_roles), db: Session = Depends(get_db)):
    campaign = find_campaign(db, campaign_id, user)
    if user.role != "admin" and campaign.status != "Pending":
        raise HTTPException(status_code=403, detail="Store managers can only delete pending campaigns")
    db.delete(campaign)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
