from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from ..auth import require_admin
from ..database import get_db
from ..models import Bike, Brand
from ..schemas import BikeCreate, BikeOut, BikeUpdate

router = APIRouter(prefix="/api/bikes", tags=["bikes"])


@router.get("", response_model=list[BikeOut])
def list_bikes(
    db: Session = Depends(get_db),
    search: str | None = None,
    brand: str | None = None,
    min_price: float | None = Query(default=None, ge=0),
    max_price: float | None = Query(default=None, ge=0),
    min_range: int | None = Query(default=None, ge=0),
):
    query = db.query(Bike)
    if search:
        query = query.filter(Bike.name.ilike(f"%{search}%"))
    if brand:
        query = query.join(Bike.brand).filter(Brand.name == brand)
    if min_price is not None:
        query = query.filter(Bike.price >= min_price)
    if max_price is not None:
        query = query.filter(Bike.price <= max_price)
    if min_range is not None:
        query = query.filter(Bike.range_km >= min_range)
    return query.order_by(Bike.is_featured.desc(), Bike.created_at.desc()).all()


@router.get("/{bike_id}", response_model=BikeOut)
def get_bike(bike_id: int, db: Session = Depends(get_db)):
    bike = db.get(Bike, bike_id)
    if not bike:
        raise HTTPException(status_code=404, detail="EV bike not found")
    return bike


@router.post("", response_model=BikeOut, status_code=201)
def create_bike(payload: BikeCreate, db: Session = Depends(get_db), _admin=Depends(require_admin)):
    bike = Bike(**payload.model_dump())
    db.add(bike)
    db.commit()
    db.refresh(bike)
    return bike


@router.patch("/{bike_id}", response_model=BikeOut)
def update_bike(bike_id: int, payload: BikeUpdate, db: Session = Depends(get_db), _admin=Depends(require_admin)):
    bike = db.get(Bike, bike_id)
    if not bike:
        raise HTTPException(status_code=404, detail="EV bike not found")
    for key, value in payload.model_dump(exclude_unset=True).items():
        setattr(bike, key, value)
    db.commit()
    db.refresh(bike)
    return bike


@router.delete("/{bike_id}", status_code=204)
def delete_bike(bike_id: int, db: Session = Depends(get_db), _admin=Depends(require_admin)):
    bike = db.get(Bike, bike_id)
    if not bike:
        raise HTTPException(status_code=404, detail="EV bike not found")
    db.delete(bike)
    db.commit()
