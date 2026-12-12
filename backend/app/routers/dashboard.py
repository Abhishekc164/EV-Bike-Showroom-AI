from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import StreamingResponse
from io import StringIO
import csv
from datetime import datetime
from sqlalchemy import func
from sqlalchemy.orm import Session

from ..auth import require_admin
from ..database import get_db
from ..models import Bike, Brand, Employee, Enquiry, Sale, Showroom, TestRide, User
from ..schemas import EmployeeIn, EmployeeOut, SaleIn

router = APIRouter(prefix="/api/dashboard", tags=["dashboard"])


@router.post("/sales")
def record_sale(payload: SaleIn, db: Session = Depends(get_db), _admin=Depends(require_admin)):
    bike = db.get(Bike, payload.bike_id)
    if not bike:
        raise HTTPException(status_code=404, detail="EV bike not found")
    if payload.showroom_id is not None and not db.get(Showroom, payload.showroom_id):
        raise HTTPException(status_code=404, detail="Showroom not found")
    if payload.employee_id is not None:
        employee = db.get(Employee, payload.employee_id)
        if not employee:
            raise HTTPException(status_code=404, detail="Employee not found")
        if payload.showroom_id is not None and employee.showroom_id != payload.showroom_id:
            raise HTTPException(status_code=400, detail="Employee does not belong to the selected showroom")
    sale = Sale(
        bike_id=payload.bike_id,
        quantity=payload.quantity,
        sale_price=payload.sale_price,
        showroom_id=payload.showroom_id,
        employee_id=payload.employee_id,
    )
    db.add(sale)
    db.commit()
    db.refresh(sale)
    return {"id": sale.id, "bike_id": sale.bike_id, "quantity": sale.quantity, "sold_at": sale.sold_at}


@router.get("/employees", response_model=list[EmployeeOut])
def list_employees(db: Session = Depends(get_db), _admin=Depends(require_admin)):
    return db.query(Employee).order_by(Employee.status.desc(), Employee.name).all()


@router.post("/employees", response_model=EmployeeOut, status_code=201)
def create_employee(payload: EmployeeIn, db: Session = Depends(get_db), _admin=Depends(require_admin)):
    showroom = db.get(Showroom, payload.showroom_id)
    if not showroom:
        raise HTTPException(status_code=404, detail="Showroom not found")
    if db.query(Employee).filter(Employee.email == payload.email.lower()).first():
        raise HTTPException(status_code=409, detail="Employee email already exists")
    employee = Employee(**payload.model_dump(), email=payload.email.lower())
    db.add(employee)
    db.commit()
    db.refresh(employee)
    return employee


@router.get("/showroom-performance")
def showroom_performance(db: Session = Depends(get_db), _admin=Depends(require_admin)):
    showrooms = db.query(Showroom).all()
    results = []
    for showroom in showrooms:
        employee_count = db.query(func.count(Employee.id)).filter(Employee.showroom_id == showroom.id).scalar() or 0
        units_sold = db.query(func.coalesce(func.sum(Sale.quantity), 0)).filter(Sale.showroom_id == showroom.id).scalar() or 0
        revenue = db.query(func.coalesce(func.sum(Sale.sale_price * Sale.quantity), 0)).filter(Sale.showroom_id == showroom.id).scalar() or 0
        results.append({
            "showroom_id": showroom.id,
            "showroom": showroom.name,
            "city": showroom.city,
            "employees": employee_count,
            "units_sold": units_sold,
            "revenue": revenue,
        })
    return sorted(results, key=lambda item: item["units_sold"], reverse=True)


@router.get("/stats")
def stats(db: Session = Depends(get_db), _admin=Depends(require_admin)):
    return {
        "bikes": db.query(func.count(Bike.id)).scalar() or 0,
        "brands": db.query(func.count(func.distinct(Bike.brand_id))).scalar() or 0,
        "customers": db.query(func.count(User.id)).scalar() or 0,
        "enquiries": db.query(func.count(Enquiry.id)).scalar() or 0,
        "test_rides": db.query(func.count(TestRide.id)).scalar() or 0,
        "inventory_value": db.query(func.coalesce(func.sum(Bike.price * Bike.stock), 0)).scalar() or 0,
    }


@router.get("/bike-popularity")
def bike_popularity(db: Session = Depends(get_db), _admin=Depends(require_admin)):
    bikes = db.query(Bike).all()
    results = []
    for bike in bikes:
        enquiry_count = db.query(func.count(Enquiry.id)).filter(Enquiry.bike_id == bike.id).scalar() or 0
        ride_count = db.query(func.count(TestRide.id)).filter(TestRide.bike_id == bike.id).scalar() or 0
        sold_quantity = db.query(func.coalesce(func.sum(Sale.quantity), 0)).filter(Sale.bike_id == bike.id).scalar() or 0
        results.append({
            "bike_id": bike.id,
            "bike": bike.name,
            "brand": bike.brand.name if bike.brand else "",
            "enquiries": enquiry_count,
            "test_rides": ride_count,
            "interest_score": enquiry_count + ride_count,
            "units_sold": sold_quantity,
        })
    return sorted(results, key=lambda item: item["interest_score"], reverse=True)


@router.get("/customers")
def customer_list(db: Session = Depends(get_db), _admin=Depends(require_admin)):
    customers = db.query(User).filter(User.role == "customer").order_by(User.created_at.desc()).all()
    results = []
    for customer in customers:
        enquiry_count = db.query(func.count(Enquiry.id)).filter(Enquiry.email == customer.email).scalar() or 0
        ride_count = db.query(func.count(TestRide.id)).filter(TestRide.email == customer.email).scalar() or 0
        completed_visits = db.query(func.count(TestRide.id)).filter(
            TestRide.email == customer.email,
            TestRide.status == "completed",
        ).scalar() or 0
        results.append({
            "id": customer.id,
            "name": customer.name,
            "email": customer.email,
            "enquiries": enquiry_count,
            "test_rides": ride_count,
            "completed_visits": completed_visits,
            "joined_at": customer.created_at,
        })
    return results


@router.get("/visitors")
def showroom_visitors(db: Session = Depends(get_db), _admin=Depends(require_admin)):
    rides = db.query(TestRide).order_by(TestRide.preferred_date.desc()).all()
    return [
        {
            "id": ride.id,
            "name": ride.name,
            "email": ride.email,
            "phone": ride.phone,
            "bike_id": ride.bike_id,
            "showroom": ride.showroom_location,
            "purchase_purpose": ride.purchase_purpose,
            "preferred_date": ride.preferred_date,
            "status": ride.status,
            "created_at": ride.created_at,
        }
        for ride in rides
    ]


@router.get("/powerbi-export")
def powerbi_export(db: Session = Depends(get_db), _admin=Depends(require_admin)):
    output = StringIO()
    writer = csv.writer(output)
    writer.writerow(["bike_id", "brand", "bike", "enquiries", "test_rides", "interest_score", "units_sold", "exported_at"])
    bikes = db.query(Bike).all()
    exported_at = datetime.utcnow().isoformat()
    for bike in bikes:
        enquiry_count = db.query(func.count(Enquiry.id)).filter(Enquiry.bike_id == bike.id).scalar() or 0
        ride_count = db.query(func.count(TestRide.id)).filter(TestRide.bike_id == bike.id).scalar() or 0
        sold_quantity = db.query(func.coalesce(func.sum(Sale.quantity), 0)).filter(Sale.bike_id == bike.id).scalar() or 0
        writer.writerow([
            bike.id,
            bike.brand.name if bike.brand else "",
            bike.name,
            enquiry_count,
            ride_count,
            enquiry_count + ride_count,
            sold_quantity,
            exported_at,
        ])
    output.seek(0)
    return StreamingResponse(
        iter([output.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=ev-showroom-powerbi.csv"},
    )
