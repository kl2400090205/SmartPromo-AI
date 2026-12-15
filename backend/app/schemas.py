from datetime import date, datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

UserRole = Literal["admin", "store_manager", "inventory_staff", "customer"]


class ORMModel(BaseModel):
    model_config = ConfigDict(from_attributes=True)


class ProductCreate(BaseModel):
    name: str = Field(min_length=2, max_length=160)
    category: str = Field(min_length=2, max_length=80)
    available_stock: int = Field(ge=0)
    selling_price: float = Field(gt=0)
    cost_price: float = Field(ge=0)
    historical_sales: int = Field(default=0, ge=0)
    demand_level: Literal["Low", "Medium", "High"] = "Medium"
    region: str = Field(default="Bengaluru", min_length=2, max_length=80)

    @model_validator(mode="after")
    def ensure_non_negative_margin(self):
        if self.cost_price > self.selling_price:
            raise ValueError("Cost price cannot exceed selling price")
        return self


class ProductUpdate(ProductCreate):
    pass


class StockUpdate(BaseModel):
    quantity: int = Field(ge=0)


class ProductOut(ORMModel):
    id: str
    name: str
    category: str
    available_stock: int
    selling_price: float
    cost_price: float
    profit_margin: float
    historical_sales: int
    demand_level: str
    region: str
    inventory_status: str


class CustomerOut(ORMModel):
    id: str
    name: str
    segment: str
    preferred_category: str
    total_purchases: int
    avg_spending: float
    purchase_frequency: float
    region: str
    last_purchase: date | None


class SegmentOut(BaseModel):
    name: str
    customers: int
    percentage: float
    average_spending: float
    purchase_frequency: float
    preferred_categories: list[str]


class SegmentationResponse(BaseModel):
    method: str
    customer_count: int
    segments: list[SegmentOut]


class CampaignCreate(BaseModel):
    name: str = Field(min_length=3, max_length=160)
    product_id: str
    target_segment: Literal[
        "Budget Shoppers",
        "Frequent Buyers",
        "Premium Customers",
        "Occasional Shoppers",
        "Discount Seekers",
    ]
    discount_pct: float = Field(ge=0, le=80)
    start_date: date
    end_date: date

    @model_validator(mode="after")
    def validate_dates(self):
        if self.end_date < self.start_date:
            raise ValueError("End date must be on or after start date")
        return self


class CampaignUpdate(CampaignCreate):
    pass


class CampaignStatusUpdate(BaseModel):
    status: Literal["Approved", "Rejected", "Active", "Completed"]


class CampaignOut(ORMModel):
    id: str
    name: str
    product_id: str
    product_name: str
    target_segment: str
    discount_pct: float
    start_date: date
    end_date: date
    status: str
    estimated_revenue: float
    estimated_profit: float


class RecommendationOut(ORMModel):
    id: int
    product_id: str
    product_name: str
    category: str
    current_stock: int
    profit_margin: float
    demand_level: str
    decision: str
    priority: str
    target_segment: str
    recommended_discount: float
    promotion_objective: str
    expected_sales_impact: int
    estimated_revenue: float
    estimated_profit_impact: float
    operational_risk: str
    explanation: str
    method: str
    created_at: datetime


class ForecastOut(BaseModel):
    product_id: str
    product_name: str
    historical_sales: int
    predicted_demand: int
    demand_trend: str
    current_stock: int
    stockout_risk: str
    suggested_inventory_action: str
    forecast_days: int
    method: str


class SalesTrendOut(BaseModel):
    month: str
    revenue: float
    orders: int


class TopProductOut(BaseModel):
    name: str
    value: int


class DashboardOut(BaseModel):
    total_products: int
    total_customers: int
    active_customers: int
    monthly_revenue: float
    low_stock_products: int
    excess_inventory: int
    active_campaigns: int
    inventory_distribution: dict[str, int]
    sales_trends: list[SalesTrendOut]
    top_selling_products: list[TopProductOut]
    customer_segment_distribution: list[SegmentOut]
    demo_estimates: bool


class LoginRequest(BaseModel):
    email: str = Field(min_length=3, max_length=254)
    password: str = Field(min_length=1, max_length=128)
    role: UserRole

    @field_validator("email")
    @classmethod
    def normalize_email(cls, value: str) -> str:
        normalized = value.strip().lower()
        if "@" not in normalized:
            raise ValueError("A valid email address is required")
        return normalized


class AuthUserOut(BaseModel):
    id: int
    email: str
    name: str
    role: UserRole
    store_id: str | None
    customer_id: str | None


class AuthSessionOut(BaseModel):
    user: AuthUserOut | None


class UserCreate(BaseModel):
    name: str = Field(min_length=2, max_length=160)
    email: str = Field(min_length=3, max_length=254)
    password: str = Field(min_length=12, max_length=128)
    role: UserRole
    store_id: str | None = Field(default=None, max_length=80)
    customer_id: str | None = None

    @field_validator("email")
    @classmethod
    def normalize_email(cls, value: str) -> str:
        normalized = value.strip().lower()
        if "@" not in normalized:
            raise ValueError("A valid email address is required")
        return normalized

    @model_validator(mode="after")
    def validate_role_assignment(self):
        if self.role in ("store_manager", "inventory_staff") and not self.store_id:
            raise ValueError("A store must be assigned to store staff")
        if self.role == "customer" and not self.customer_id:
            raise ValueError("A customer profile must be assigned to customer accounts")
        return self


class UserRoleUpdate(BaseModel):
    role: UserRole
    store_id: str | None = Field(default=None, max_length=80)
    customer_id: str | None = None

    @model_validator(mode="after")
    def validate_role_assignment(self):
        if self.role in ("store_manager", "inventory_staff") and not self.store_id:
            raise ValueError("A store must be assigned to store staff")
        if self.role == "customer" and not self.customer_id:
            raise ValueError("A customer profile must be assigned to customer accounts")
        return self
