from uuid import uuid4

from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import Campaign, Product, Recommendation, Transaction, User
from ..schemas import ProductCreate, ProductOut, ProductUpdate, StockUpdate
from ..services.authentication import ensure_store_access, require_roles
from ..services.profit_analysis import stock_status

router = APIRouter(prefix="/api/inventory", tags=["Inventory"])


def product_response(product: Product) -> dict:
    return {
        "id": product.id,
        "name": product.name,
        "category": product.category,
        "available_stock": product.available_stock,
        "selling_price": product.selling_price,
        "cost_price": product.cost_price,
        "profit_margin": product.profit_margin,
        "historical_sales": product.historical_sales,
        "demand_level": product.demand_level,
        "region": product.region,
        "inventory_status": stock_status(product.available_stock),
    }


inventory_roles = require_roles("admin", "store_manager", "inventory_staff")
manage_inventory_roles = require_roles("admin", "store_manager", "inventory_staff")
delete_inventory_roles = require_roles("admin", "store_manager")


def find_product(db: Session, product_id: str, user: User) -> Product:
    product = db.get(Product, product_id)
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    ensure_store_access(user, product.region)
    return product


def apply_product_data(product: Product, payload: ProductCreate, user: User) -> None:
    product.name = payload.name.strip()
    product.category = payload.category.strip()
    product.available_stock = payload.available_stock
    product.selling_price = payload.selling_price
    product.cost_price = payload.cost_price
    product.profit_margin = round((payload.selling_price - payload.cost_price) / payload.selling_price * 100, 2)
    product.historical_sales = payload.historical_sales
    product.demand_level = payload.demand_level
    product.region = payload.region.strip() if user.role == "admin" else user.store_id


@router.get("", response_model=list[ProductOut], summary="List retail inventory")
def list_inventory(user: User = Depends(inventory_roles), db: Session = Depends(get_db)):
    query = db.query(Product)
    if user.role != "admin":
        query = query.filter(Product.region == user.store_id)
    return [product_response(item) for item in query.order_by(Product.name).all()]


@router.get("/{product_id}", response_model=ProductOut, summary="Get one product")
def get_inventory_item(product_id: str, user: User = Depends(inventory_roles), db: Session = Depends(get_db)):
    return product_response(find_product(db, product_id, user))


@router.post("", response_model=ProductOut, status_code=status.HTTP_201_CREATED, summary="Create a product")
def create_product(payload: ProductCreate, user: User = Depends(manage_inventory_roles), db: Session = Depends(get_db)):
    product = Product(id=f"PRD-{uuid4().hex[:8].upper()}")
    apply_product_data(product, payload, user)
    db.add(product)
    db.commit()
    db.refresh(product)
    return product_response(product)


@router.put("/{product_id}", response_model=ProductOut, summary="Replace product details")
def update_product(product_id: str, payload: ProductUpdate, user: User = Depends(manage_inventory_roles), db: Session = Depends(get_db)):
    product = find_product(db, product_id, user)
    apply_product_data(product, payload, user)
    db.commit()
    db.refresh(product)
    return product_response(product)


@router.patch("/{product_id}/stock", response_model=ProductOut, summary="Set available stock")
def update_stock(product_id: str, payload: StockUpdate, user: User = Depends(manage_inventory_roles), db: Session = Depends(get_db)):
    product = find_product(db, product_id, user)
    product.available_stock = payload.quantity
    db.commit()
    db.refresh(product)
    return product_response(product)


@router.delete("/{product_id}", status_code=status.HTTP_204_NO_CONTENT, summary="Delete a product")
def delete_product(product_id: str, user: User = Depends(delete_inventory_roles), db: Session = Depends(get_db)):
    product = find_product(db, product_id, user)
    for model in (Transaction, Campaign, Recommendation):
        db.query(model).filter(model.product_id == product_id).delete(synchronize_session=False)
    db.delete(product)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
