from datetime import date, timedelta
import os

from sqlalchemy.orm import Session

from ..models import Campaign, Customer, Product, Transaction, User
from ..services.customer_segmentation import assign_segments
from ..services.profit_analysis import campaign_estimate
from ..services.authentication import hash_password

PRODUCTS = [
    ("PRD-1001", "Tata Gold Tea", "Groceries", 320, 245, 188, 23, 620, "High", "Bengaluru"),
    ("PRD-1002", "Aashirvaad Atta 5kg", "Groceries", 34, 289, 238, 18, 480, "High", "Bengaluru"),
    ("PRD-1003", "Britannia Good Day", "Groceries", 1000, 95, 68, 28, 210, "Low", "Mysuru"),
    ("PRD-1004", "Amul Taaza Milk", "Beverages", 30, 30, 24, 20, 900, "High", "Bengaluru"),
    ("PRD-1005", "Coca-Cola 750ml", "Beverages", 540, 45, 34, 24, 390, "Medium", "Mysuru"),
    ("PRD-1006", "Real Fruit Juice", "Beverages", 128, 110, 79, 28, 260, "Medium", "Bengaluru"),
    ("PRD-1007", "Himalaya Face Wash", "Personal Care", 420, 189, 132, 30, 230, "Medium", "Chennai"),
    ("PRD-1008", "Dettol Handwash", "Personal Care", 18, 99, 72, 27, 530, "High", "Bengaluru"),
    ("PRD-1009", "Vaseline Body Lotion", "Personal Care", 210, 320, 235, 27, 185, "Medium", "Chennai"),
    ("PRD-1010", "boAt Rockerz Headphones", "Electronics", 48, 1499, 1120, 25, 115, "High", "Bengaluru"),
    ("PRD-1011", "Samsung 32-inch LED TV", "Electronics", 12, 18499, 16150, 13, 36, "Medium", "Mysuru"),
    ("PRD-1012", "Mi Power Bank 10000mAh", "Electronics", 185, 1299, 1040, 20, 65, "Low", "Chennai"),
    ("PRD-1013", "Surf Excel 2kg", "Household", 260, 399, 302, 24, 340, "High", "Bengaluru"),
    ("PRD-1014", "Prestige Pressure Cooker", "Household", 22, 2499, 2050, 18, 52, "Medium", "Mysuru"),
    ("PRD-1015", "Scotch-Brite Scrub Pads", "Household", 480, 75, 49, 35, 95, "Low", "Chennai"),
]

CUSTOMERS = [
    ("CUS-1048", "Priya Sharma", "Frequent Buyers", "Groceries", "Bengaluru"),
    ("CUS-1049", "Rahul Mehta", "Premium Customers", "Electronics", "Bengaluru"),
    ("CUS-1050", "Ananya Iyer", "Budget Shoppers", "Personal Care", "Chennai"),
    ("CUS-1051", "Vikram Singh", "Discount Seekers", "Groceries", "Mysuru"),
    ("CUS-1052", "Meera Kapoor", "Occasional Shoppers", "Household", "Bengaluru"),
    ("CUS-1053", "Arjun Reddy", "Frequent Buyers", "Beverages", "Hyderabad"),
    ("CUS-1054", "Neha Gupta", "Premium Customers", "Personal Care", "Chennai"),
]


def seed_database(db: Session) -> None:
    if db.query(Product).first():
        seed_demo_users(db)
        return

    products = []
    for row in PRODUCTS:
        product = Product(
            id=row[0], name=row[1], category=row[2], available_stock=row[3],
            selling_price=row[4], cost_price=row[5], profit_margin=row[6],
            historical_sales=row[7], demand_level=row[8], region=row[9],
        )
        products.append(product)
        db.add(product)

    customers = []
    for row in CUSTOMERS:
        customer = Customer(
            id=row[0], name=row[1], segment=row[2], preferred_category=row[3],
            region=row[4], total_purchases=0, avg_spending=0, purchase_frequency=0,
        )
        customers.append(customer)
        db.add(customer)
    db.flush()

    # Deterministic transaction history spans six months and supports forecast/segment demos.
    today = date.today()
    purchase_counts = {customer.id: 0 for customer in customers}
    spend_totals = {customer.id: 0.0 for customer in customers}
    last_purchases = {}
    transaction_number = 1
    category_products = {}
    for product in products:
        category_products.setdefault(product.category, []).append(product)

    for week in range(26):
        for customer_index, customer in enumerate(customers):
            product_list = category_products[customer.preferred_category]
            product = product_list[(week + customer_index) % len(product_list)]
            quantity = 1 + ((week + customer_index) % (3 if customer_index % 2 else 4))
            purchase_date = today - timedelta(days=week * 7 + (customer_index % 5))
            amount = round(product.selling_price * quantity, 2)
            db.add(Transaction(
                id=f"TXN-{transaction_number:05d}",
                customer_id=customer.id,
                product_id=product.id,
                quantity=quantity,
                purchase_date=purchase_date,
                total_amount=amount,
            ))
            transaction_number += 1
            purchase_counts[customer.id] += 1
            spend_totals[customer.id] += amount
            last_purchases[customer.id] = max(last_purchases.get(customer.id, purchase_date), purchase_date)

    db.flush()
    for customer in customers:
        count = purchase_counts[customer.id]
        customer.total_purchases = count
        customer.avg_spending = round(spend_totals[customer.id] / max(1, count), 2)
        customer.purchase_frequency = round(count / 6, 2)
        customer.last_purchase = last_purchases.get(customer.id)

    start = today - timedelta(days=3)
    campaigns = [
        ("CMP-501", "Festive Grocery Move", "PRD-1003", "Frequent Buyers", 10, start + timedelta(days=2), start + timedelta(days=9), "Pending", 380),
        ("CMP-502", "Milk Essentials Drop", "PRD-1004", "Budget Shoppers", 5, today - timedelta(days=2), today + timedelta(days=4), "Approved", 260),
        ("CMP-503", "Personal Care Week", "PRD-1007", "Discount Seekers", 12, today - timedelta(days=3), today + timedelta(days=3), "Active", 190),
        ("CMP-504", "TV Holiday Upgrade", "PRD-1011", "Premium Customers", 8, today + timedelta(days=6), today + timedelta(days=17), "Pending", 12),
        ("CMP-505", "Kitchen Combo Sale", "PRD-1014", "Occasional Shoppers", 15, today - timedelta(days=14), today - timedelta(days=5), "Completed", 32),
    ]
    for campaign_id, name, product_id, segment, discount, from_date, to_date, status, units in campaigns:
        product = next(item for item in products if item.id == product_id)
        revenue, profit = campaign_estimate(product, discount, units)
        db.add(Campaign(
            id=campaign_id, name=name, product_id=product_id, target_segment=segment,
            discount_pct=discount, start_date=from_date, end_date=to_date,
            status=status, estimated_revenue=revenue, estimated_profit=profit,
        ))

    db.commit()
    assign_segments(db)
    db.commit()
    seed_demo_users(db)


def seed_demo_users(db: Session) -> None:
    customers = {
        "admin": ("DEMO_ADMIN_EMAIL", "admin@smartpromo.demo", "DEMO_ADMIN_PASSWORD", "Admin Demo", "admin", None, None),
        "manager": ("DEMO_MANAGER_EMAIL", "manager@smartpromo.demo", "DEMO_MANAGER_PASSWORD", "Store Manager Demo", "store_manager", "Bengaluru", None),
        "inventory": ("DEMO_INVENTORY_EMAIL", "inventory@smartpromo.demo", "DEMO_INVENTORY_PASSWORD", "Inventory Staff Demo", "inventory_staff", "Bengaluru", None),
        "customer": ("DEMO_CUSTOMER_EMAIL", "customer@smartpromo.demo", "DEMO_CUSTOMER_PASSWORD", "Customer Demo", "customer", "Bengaluru", "CUS-1048"),
    }
    missing = [
        password_key for config in customers.values()
        if not (os.getenv(password_key := config[2]) or "").strip()
    ]
    if missing:
        raise RuntimeError(
            "Demo accounts are not configured. Set these backend environment variables: "
            + ", ".join(missing)
        )

    for email_key, default_email, password_key, name, role, store_id, customer_id in customers.values():
        email = os.getenv(email_key, default_email).strip().lower()
        existing = db.query(User).filter(User.email == email).first()
        if existing:
            continue
        if customer_id and not db.get(Customer, customer_id):
            raise RuntimeError(f"Demo customer profile {customer_id} does not exist")
        db.add(User(
            email=email,
            name=name,
            password_hash=hash_password(os.environ[password_key]),
            role=role,
            store_id=store_id,
            customer_id=customer_id,
        ))
    db.commit()
