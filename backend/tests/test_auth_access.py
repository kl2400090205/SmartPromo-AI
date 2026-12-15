from datetime import date, timedelta

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.database import Base, get_db
from app.models import Customer, Product, User
from app.routes import auth, campaigns, customer_portal, customers, dashboard, forecasting, inventory, recommendations, users
from app.services.authentication import hash_password


@pytest.fixture
def client(tmp_path):
    engine = create_engine(
        f"sqlite:///{tmp_path / 'rbac-test.db'}",
        connect_args={"check_same_thread": False},
    )
    test_sessions = sessionmaker(autocommit=False, autoflush=False, bind=engine)
    Base.metadata.create_all(bind=engine)
    db = test_sessions()
    password_hash = hash_password("TestPassword!2026")
    db.add_all([
        Customer(
            id="CUS-BLR",
            name="Bengaluru Customer",
            segment="Frequent Buyers",
            preferred_category="Groceries",
            region="Bengaluru",
        ),
        Customer(
            id="CUS-MYS",
            name="Mysuru Customer",
            segment="Budget Shoppers",
            preferred_category="Electronics",
            region="Mysuru",
        ),
        Product(
            id="PRD-BLR",
            name="Bengaluru Test Product",
            category="Groceries",
            available_stock=40,
            selling_price=100,
            cost_price=60,
            profit_margin=40,
            historical_sales=30,
            demand_level="Low",
            region="Bengaluru",
        ),
        Product(
            id="PRD-MYS",
            name="Mysuru Test Product",
            category="Electronics",
            available_stock=400,
            selling_price=200,
            cost_price=120,
            profit_margin=40,
            historical_sales=20,
            demand_level="Low",
            region="Mysuru",
        ),
        User(email="admin@test.local", name="Test Admin", password_hash=password_hash, role="admin"),
        User(email="manager@test.local", name="Test Manager", password_hash=password_hash, role="store_manager", store_id="Bengaluru"),
        User(email="staff@test.local", name="Test Staff", password_hash=password_hash, role="inventory_staff", store_id="Bengaluru"),
        User(email="customer@test.local", name="Test Customer", password_hash=password_hash, role="customer", store_id="Bengaluru", customer_id="CUS-BLR"),
    ])
    db.commit()
    db.close()

    test_app = FastAPI()
    for router in (auth.router, users.router, customer_portal.router, dashboard.router, inventory.router, customers.router, recommendations.router, forecasting.router, campaigns.router):
        test_app.include_router(router)

    def override_get_db():
        session = test_sessions()
        try:
            yield session
        finally:
            session.close()

    test_app.dependency_overrides[get_db] = override_get_db
    with TestClient(test_app) as test_client:
        yield test_client
    test_app.dependency_overrides.clear()
    engine.dispose()


def sign_in(client: TestClient, email: str, role: str):
    response = client.post(
        "/api/auth/login",
        json={"email": email, "password": "TestPassword!2026", "role": role},
    )
    assert response.status_code == 200
    return response


def test_authentication_checks_role_and_returns_401_for_anonymous_requests(client):
    assert client.get("/api/inventory").status_code == 401
    session = client.get("/api/auth/session")
    assert session.status_code == 200
    assert session.json() == {"user": None}

    mismatch = client.post(
        "/api/auth/login",
        json={"email": "staff@test.local", "password": "TestPassword!2026", "role": "admin"},
    )
    assert mismatch.status_code == 401
    assert mismatch.json()["detail"] == "Invalid credentials or incorrect role selected."

    response = sign_in(client, "admin@test.local", "admin")
    assert "httponly" in response.headers["set-cookie"].lower()
    assert "password_hash" not in response.json()
    assert client.get("/api/users").status_code == 200

    assert client.post("/api/auth/logout").status_code == 204
    assert client.get("/api/auth/me").status_code == 401


def test_store_manager_is_scoped_and_cannot_approve_campaigns(client):
    sign_in(client, "manager@test.local", "store_manager")
    inventory = client.get("/api/inventory")
    assert inventory.status_code == 200
    assert [product["id"] for product in inventory.json()] == ["PRD-BLR"]
    assert client.get("/api/inventory/PRD-MYS").status_code == 404
    assert client.get("/api/customers").status_code == 403

    today = date.today()
    campaign = client.post("/api/campaigns", json={
        "name": "Store Test Campaign",
        "product_id": "PRD-BLR",
        "target_segment": "Frequent Buyers",
        "discount_pct": 5,
        "start_date": today.isoformat(),
        "end_date": (today + timedelta(days=7)).isoformat(),
    })
    assert campaign.status_code == 201
    campaign_id = campaign.json()["id"]
    assert client.patch(f"/api/campaigns/{campaign_id}/status", json={"status": "Approved"}).status_code == 403

    sign_in(client, "admin@test.local", "admin")
    assert client.patch(f"/api/campaigns/{campaign_id}/status", json={"status": "Approved"}).status_code == 200


def test_inventory_staff_can_manage_stock_but_cannot_delete_or_manage_campaigns(client):
    sign_in(client, "staff@test.local", "inventory_staff")
    created = client.post("/api/inventory", json={
        "name": "Staff Added Product",
        "category": "Groceries",
        "available_stock": 20,
        "selling_price": 100,
        "cost_price": 60,
        "historical_sales": 15,
        "demand_level": "Low",
        "region": "Mysuru",
    })
    assert created.status_code == 201
    product_id = created.json()["id"]
    assert created.json()["region"] == "Bengaluru"
    assert client.delete(f"/api/inventory/{product_id}").status_code == 403
    assert client.get("/api/dashboard").status_code == 403
    assert client.get("/api/campaigns").status_code == 403

    stock = client.patch(f"/api/inventory/{product_id}/stock", json={"quantity": 1})
    assert stock.status_code == 200
    generated = client.post("/api/recommendations/generate")
    recommendation = next(item for item in generated.json() if item["product_id"] == product_id)
    assert recommendation["decision"] == "Restock First"
    assert recommendation["recommended_discount"] == 0


def test_customer_portal_only_returns_the_signed_in_customers_profile(client):
    sign_in(client, "customer@test.local", "customer")
    portal = client.get("/api/customer/dashboard?customer_id=CUS-MYS")
    assert portal.status_code == 200
    assert portal.json()["profile"]["id"] == "CUS-BLR"
    assert client.get("/api/customers/CUS-MYS").status_code == 403
    assert client.get("/api/inventory").status_code == 403
