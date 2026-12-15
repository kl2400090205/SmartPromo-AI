from collections import Counter

import numpy as np
import pandas as pd
from sklearn.cluster import KMeans
from sklearn.preprocessing import StandardScaler
from sqlalchemy.orm import Session

from ..models import Customer, Product, Transaction

SEGMENTS = [
    "Budget Shoppers",
    "Frequent Buyers",
    "Premium Customers",
    "Occasional Shoppers",
    "Discount Seekers",
]


def _rule_segment(customer: Customer) -> str:
    if customer.purchase_frequency >= 4 or customer.total_purchases >= 35:
        return "Frequent Buyers"
    if customer.avg_spending >= 30000:
        return "Premium Customers"
    if customer.total_purchases <= 10:
        return "Occasional Shoppers"
    if customer.avg_spending <= 11000:
        return "Discount Seekers"
    return "Budget Shoppers"


def assign_segments(db: Session) -> tuple[str, int]:
    customers = db.query(Customer).all()
    transactions = db.query(Transaction).all()
    if len(customers) < 5 or len(transactions) < 20:
        for customer in customers:
            customer.segment = _rule_segment(customer)
        db.flush()
        return "Transparent rule-based fallback (insufficient transaction data)", len(customers)

    transaction_frame = pd.DataFrame(
        [{"customer_id": item.customer_id, "quantity": item.quantity, "amount": item.total_amount} for item in transactions]
    )
    aggregates = transaction_frame.groupby("customer_id").agg(
        purchase_count=("quantity", "count"),
        units=("quantity", "sum"),
        spend=("amount", "sum"),
        avg_order=("amount", "mean"),
    )
    customer_ids = [customer.id for customer in customers]
    features = aggregates.reindex(customer_ids).fillna(0)
    scaled = StandardScaler().fit_transform(features[["purchase_count", "units", "spend", "avg_order"]])
    cluster_count = min(len(SEGMENTS), len(customers))
    labels = KMeans(n_clusters=cluster_count, random_state=42, n_init=10).fit_predict(scaled)
    clustered = features.assign(cluster=labels)
    profiles = clustered.groupby("cluster").mean(numeric_only=True)
    ranked = profiles.sort_values(["avg_order", "spend", "purchase_count"], ascending=[False, False, False])
    cluster_to_segment = {}
    for rank, cluster in enumerate(ranked.index):
        if rank == 0:
            segment = "Premium Customers"
        elif rank == 1:
            segment = "Frequent Buyers"
        elif rank == 2:
            segment = "Discount Seekers"
        elif rank == 3:
            segment = "Budget Shoppers"
        else:
            segment = "Occasional Shoppers"
        cluster_to_segment[cluster] = segment

    for customer, label in zip(customers, labels):
        customer.segment = cluster_to_segment[int(label)]
    db.flush()
    return "KMeans (scikit-learn) on transaction aggregates", len(customers)


def segment_statistics(
    db: Session,
    customer_rows: list[Customer] | None = None,
    region: str | None = None,
) -> list[dict]:
    customers = customer_rows if customer_rows is not None else db.query(Customer).all()
    customer_ids = {customer.id for customer in customers}
    category_by_customer = {}
    product_query = db.query(Product)
    transaction_query = db.query(Transaction).join(Product, Product.id == Transaction.product_id)
    if region is not None:
        product_query = product_query.filter(Product.region == region)
        transaction_query = transaction_query.filter(Product.region == region)
    product_names = {product.id: product.category for product in product_query.all()}
    for transaction in transaction_query.all():
        if transaction.customer_id not in customer_ids:
            continue
        category = product_names.get(transaction.product_id)
        if category:
            category_by_customer.setdefault(transaction.customer_id, []).append(category)

    result = []
    total = max(1, len(customers))
    for segment in SEGMENTS:
        group = [customer for customer in customers if customer.segment == segment]
        categories = Counter()
        for customer in group:
            categories.update(category_by_customer.get(customer.id, []))
        result.append({
            "name": segment,
            "customers": len(group),
            "percentage": round(len(group) / total * 100, 1),
            "average_spending": round(float(np.mean([customer.avg_spending for customer in group])) if group else 0, 2),
            "purchase_frequency": round(float(np.mean([customer.purchase_frequency for customer in group])) if group else 0, 2),
            "preferred_categories": [category for category, _ in categories.most_common(3)],
        })
    return result
