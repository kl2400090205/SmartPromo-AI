import os
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .database import Base, SessionLocal, engine
from .data.seed_data import seed_database
from .routes import auth, campaigns, customer_portal, customers, dashboard, forecasting, inventory, recommendations, users


@asynccontextmanager
async def lifespan(_app: FastAPI):
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        seed_database(db)
    finally:
        db.close()
    yield


app = FastAPI(
    title="SmartPromo AI API",
    description="Retail inventory, customer insight, demand forecast and promotion planning APIs. Estimates are clearly labeled and are not trained AI outputs.",
    version="1.0.0",
    lifespan=lifespan,
)

configured_origins = os.getenv(
    "FRONTEND_ORIGINS",
    "http://localhost:5173,http://127.0.0.1:5173",
)
app.add_middleware(
    CORSMiddleware,
    allow_origins=[origin.strip() for origin in configured_origins.split(",") if origin.strip()],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(users.router)
app.include_router(customer_portal.router)
app.include_router(dashboard.router)
app.include_router(inventory.router)
app.include_router(customers.router)
app.include_router(recommendations.router)
app.include_router(forecasting.router)
app.include_router(campaigns.router)


@app.get("/health", tags=["Health"], summary="Check API availability")
def health():
    return {"status": "ok", "service": "SmartPromo AI API"}
