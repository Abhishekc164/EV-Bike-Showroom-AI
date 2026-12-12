import os
from contextlib import asynccontextmanager

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy import inspect, text

from .auth import hash_password
from .database import Base, SessionLocal, database_url, engine
from .models import Bike, Brand, Employee, Showroom, User
from .routers import auth, bikes, brands, chat, customer, dashboard, enquiries, showrooms, test_rides

load_dotenv()


def seed_database():
    Base.metadata.create_all(bind=engine)
    inspector = inspect(engine)
    if "test_rides" in inspector.get_table_names():
        test_ride_columns = {column["name"] for column in inspector.get_columns("test_rides")}
        if "purchase_purpose" not in test_ride_columns:
            with engine.begin() as connection:
                connection.execute(text(
                    "ALTER TABLE test_rides ADD COLUMN purchase_purpose "
                    "VARCHAR(100) NOT NULL DEFAULT 'Other'"
                ))
    if "sales" in inspector.get_table_names():
        sale_columns = {column["name"] for column in inspector.get_columns("sales")}
        with engine.begin() as connection:
            if "showroom_id" not in sale_columns:
                connection.execute(text("ALTER TABLE sales ADD COLUMN showroom_id INTEGER NULL"))
            if "employee_id" not in sale_columns:
                connection.execute(text("ALTER TABLE sales ADD COLUMN employee_id INTEGER NULL"))
    db = SessionLocal()
    try:
        if db.query(Showroom).count() == 0:
            db.add_all([
                Showroom(
                    city="Bengaluru",
                    name="River Store Rajajinagar",
                    address="Balaji Electric Vehicles Pvt Ltd, 1026/29, Dr Rajkumar Road, 1st Main Rd, Bengaluru",
                    phone="092402 17109",
                    map_url="https://www.google.com/maps/place/River+Store+Rajajinagar/",
                ),
                Showroom(
                    city="Bengaluru",
                    name="Oben Electric - Singasandra",
                    address="No. 37/28, Hosur Road, Singasandra, Bengaluru",
                    phone="080 4833 2616",
                    map_url="https://www.google.com/maps/place/Oben+Electric+Bike+Showroom+-+Singasandra,+Bengaluru/",
                ),
                Showroom(
                    city="Bengaluru",
                    name="Oben Electric - HSR Layout",
                    address="443, 17th Cross Road, HSR Layout, Bengaluru",
                    phone="080 4431 9306",
                    map_url="https://www.google.com/maps/place/Oben+Electric+Bike+Showroom+-+HSR+Layout,+Bengaluru/",
                ),
                Showroom(
                    city="Mumbai",
                    name="EV showroom search - Mumbai",
                    address="Search current EV two-wheeler dealers in Mumbai on Google Maps",
                    phone=None,
                    map_url="https://www.google.com/maps/search/EV+bike+showroom+Mumbai/",
                ),
                Showroom(
                    city="Delhi",
                    name="EV showroom search - Delhi",
                    address="Search current EV two-wheeler dealers in Delhi on Google Maps",
                    phone=None,
                    map_url="https://www.google.com/maps/search/EV+bike+showroom+Delhi/",
                ),
                Showroom(
                    city="Pune",
                    name="EV showroom search - Pune",
                    address="Search current EV two-wheeler dealers in Pune on Google Maps",
                    phone=None,
                    map_url="https://www.google.com/maps/search/EV+bike+showroom+Pune/",
                ),
                Showroom(
                    city="Hyderabad",
                    name="EV showroom search - Hyderabad",
                    address="Search current EV two-wheeler dealers in Hyderabad on Google Maps",
                    phone=None,
                    map_url="https://www.google.com/maps/search/EV+bike+showroom+Hyderabad/",
                ),
                Showroom(
                    city="Chennai",
                    name="EV showroom search - Chennai",
                    address="Search current EV two-wheeler dealers in Chennai on Google Maps",
                    phone=None,
                    map_url="https://www.google.com/maps/search/EV+bike+showroom+Chennai/",
                ),
            ])
            db.flush()

        if db.query(Employee).count() == 0:
            bengaluru = db.query(Showroom).filter(Showroom.city == "Bengaluru").order_by(Showroom.id).all()
            if bengaluru:
                db.add_all([
                    Employee(showroom_id=bengaluru[0].id, name="Arjun Rao", role="Sales Executive", email="arjun.rao@volterra.example", phone="080 5551 1010", status="active"),
                    Employee(showroom_id=bengaluru[0].id, name="Priya Menon", role="Showroom Manager", email="priya.menon@volterra.example", phone="080 5551 1011", status="active"),
                    Employee(showroom_id=bengaluru[-1].id, name="Rohan Kumar", role="EV Consultant", email="rohan.kumar@volterra.example", phone="080 5551 1012", status="active"),
                ])
        if db.query(Brand).count() == 0:
            brands = [
                Brand(name="Ather", description="Performance-focused urban electric mobility."),
                Brand(name="OLA", description="Connected electric scooters built for everyday India."),
                Brand(name="TVS", description="Trusted two-wheel engineering with smart EV technology."),
                Brand(name="Ultraviolette", description="Premium electric motorcycles with superbike DNA."),
            ]
            db.add_all(brands)
            db.flush()

            seed_bikes = [
                {
                    "name": "Ather 450X",
                    "model_code": "450X",
                    "price": 149000,
                    "range_km": 150,
                    "battery_kwh": 3.7,
                    "charging_time": "5h 40m",
                    "top_speed": 90,
                    "warranty": "3 years / 30,000 km",
                    "image_url": "https://images.unsplash.com/photo-1558981806-ec527fa84c39?auto=format&fit=crop&w=1200&q=85",
                    "description": "A sharp, connected performance scooter for modern city commuting.",
                    "is_featured": True,
                    "stock": 8,
                },
                {
                    "name": "OLA S1 Pro",
                    "model_code": "S1-PRO",
                    "price": 134999,
                    "range_km": 176,
                    "battery_kwh": 4.0,
                    "charging_time": "6h 30m",
                    "top_speed": 120,
                    "warranty": "3 years",
                    "image_url": "https://images.unsplash.com/photo-1576435728678-68d0fbf94e91?auto=format&fit=crop&w=1200&q=85",
                    "description": "Long-range electric mobility with connected features and rapid acceleration.",
                    "is_featured": True,
                    "stock": 12,
                },
                {
                    "name": "TVS iQube ST",
                    "model_code": "IQUBE-ST",
                    "price": 155000,
                    "range_km": 145,
                    "battery_kwh": 3.4,
                    "charging_time": "4h 18m",
                    "top_speed": 78,
                    "warranty": "3 years / 50,000 km",
                    "image_url": "https://images.unsplash.com/photo-1524592094714-0f0654e20314?auto=format&fit=crop&w=1200&q=85",
                    "description": "A refined everyday EV scooter with practical range and a premium connected cockpit.",
                    "is_featured": True,
                    "stock": 10,
                },
                {
                    "name": "Ultraviolette F77",
                    "model_code": "F77",
                    "price": 349000,
                    "range_km": 307,
                    "battery_kwh": 10.3,
                    "charging_time": "7h 30m",
                    "top_speed": 155,
                    "warranty": "3 years / unlimited km",
                    "image_url": "https://images.unsplash.com/photo-1568772585407-9361f9bf3a87?auto=format&fit=crop&w=1200&q=85",
                    "description": "An uncompromising performance electric motorcycle engineered for thrilling rides.",
                    "is_featured": True,
                    "stock": 4,
                },
            ]
            brand_map = {brand.name: brand for brand in brands}
            for index, bike in enumerate(seed_bikes):
                brand_name = ["Ather", "OLA", "TVS", "Ultraviolette"][index]
                db.add(Bike(brand_id=brand_map[brand_name].id, **bike))

        if db.query(User).filter(User.email == "admin@evshowroom.ai").first() is None:
            db.add(
                User(
                    name="Showroom Admin",
                    email="admin@evshowroom.ai",
                    password_hash=hash_password("Admin@123"),
                    role="admin",
                )
            )
        db.commit()
    finally:
        db.close()


@asynccontextmanager
async def lifespan(_app: FastAPI):
    seed_database()
    yield


app = FastAPI(
    title="EV Bike Showroom AI",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173", "*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(bikes.router)
app.include_router(brands.router)
app.include_router(enquiries.router)
app.include_router(test_rides.router)
app.include_router(chat.router)
app.include_router(dashboard.router)
app.include_router(showrooms.router)
app.include_router(customer.router)


@app.exception_handler(HTTPException)
async def http_exception_handler(_request: Request, exc: HTTPException):
    return JSONResponse(status_code=exc.status_code, content={"detail": exc.detail})


@app.exception_handler(Exception)
async def unexpected_exception_handler(_request: Request, _exc: Exception):
    return JSONResponse(
        status_code=500,
        content={"detail": "An unexpected server error occurred. Please try again."},
    )


@app.get("/api/health")
def health():
    return {
        "status": "ok",
        "database": "mysql" if database_url.startswith("mysql") else "sqlite-fallback",
    }
