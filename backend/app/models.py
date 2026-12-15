from sqlalchemy import Boolean, Column, Date, DateTime, Float, ForeignKey, Integer, String, Text
from sqlalchemy.sql import func

from .database import Base


class Product(Base):
    __tablename__ = "products"

    id = Column(String, primary_key=True, index=True)
    name = Column(String(160), nullable=False, index=True)
    category = Column(String(80), nullable=False, index=True)
    available_stock = Column(Integer, nullable=False, default=0)
    selling_price = Column(Float, nullable=False)
    cost_price = Column(Float, nullable=False)
    profit_margin = Column(Float, nullable=False, default=0)
    historical_sales = Column(Integer, nullable=False, default=0)
    demand_level = Column(String(20), nullable=False, default="Medium")
    region = Column(String(80), nullable=False, default="Bengaluru")


class Customer(Base):
    __tablename__ = "customers"

    id = Column(String, primary_key=True, index=True)
    name = Column(String(160), nullable=False)
    segment = Column(String(40), nullable=False, default="Occasional Shoppers")
    preferred_category = Column(String(80), nullable=False)
    total_purchases = Column(Integer, nullable=False, default=0)
    avg_spending = Column(Float, nullable=False, default=0)
    purchase_frequency = Column(Float, nullable=False, default=0)
    region = Column(String(80), nullable=False, default="Bengaluru")
    last_purchase = Column(Date, nullable=True)


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, autoincrement=True)
    email = Column(String(254), nullable=False, unique=True, index=True)
    name = Column(String(160), nullable=False)
    password_hash = Column(String(255), nullable=False)
    role = Column(String(32), nullable=False, index=True)
    store_id = Column(String(80), nullable=True, index=True)
    customer_id = Column(String, ForeignKey("customers.id", ondelete="SET NULL"), nullable=True, unique=True)
    is_active = Column(Boolean, nullable=False, default=True)


class Transaction(Base):
    __tablename__ = "transactions"

    id = Column(String, primary_key=True, index=True)
    customer_id = Column(String, ForeignKey("customers.id", ondelete="CASCADE"), nullable=False, index=True)
    product_id = Column(String, ForeignKey("products.id", ondelete="CASCADE"), nullable=False, index=True)
    quantity = Column(Integer, nullable=False)
    purchase_date = Column(Date, nullable=False, index=True)
    total_amount = Column(Float, nullable=False)


class Campaign(Base):
    __tablename__ = "campaigns"

    id = Column(String, primary_key=True, index=True)
    name = Column(String(160), nullable=False)
    product_id = Column(String, ForeignKey("products.id", ondelete="CASCADE"), nullable=False, index=True)
    target_segment = Column(String(40), nullable=False)
    discount_pct = Column(Float, nullable=False)
    start_date = Column(Date, nullable=False)
    end_date = Column(Date, nullable=False)
    status = Column(String(20), nullable=False, default="Pending", index=True)
    estimated_revenue = Column(Float, nullable=False, default=0)
    estimated_profit = Column(Float, nullable=False, default=0)


class Recommendation(Base):
    __tablename__ = "recommendations"

    id = Column(Integer, primary_key=True, autoincrement=True)
    product_id = Column(String, ForeignKey("products.id", ondelete="CASCADE"), nullable=False, index=True)
    product_name = Column(String(160), nullable=False)
    category = Column(String(80), nullable=False)
    current_stock = Column(Integer, nullable=False)
    profit_margin = Column(Float, nullable=False, default=0)
    demand_level = Column(String(20), nullable=False)
    decision = Column(String(30), nullable=False)
    priority = Column(String(20), nullable=False)
    target_segment = Column(String(40), nullable=False)
    recommended_discount = Column(Float, nullable=False)
    promotion_objective = Column(String(200), nullable=False)
    expected_sales_impact = Column(Integer, nullable=False)
    estimated_revenue = Column(Float, nullable=False)
    estimated_profit_impact = Column(Float, nullable=False)
    operational_risk = Column(String(240), nullable=False)
    explanation = Column(Text, nullable=False)
    method = Column(String(80), nullable=False, default="Explainable rule-based estimate")
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
