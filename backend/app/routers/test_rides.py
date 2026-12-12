from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from ..auth import require_admin
from ..database import get_db
from ..models import TestRide
from ..schemas import TestRideIn, TestRideOut

router = APIRouter(prefix="/api/test-rides", tags=["test rides"])


@router.post("", response_model=TestRideOut, status_code=201)
def create_test_ride(payload: TestRideIn, db: Session = Depends(get_db)):
    ride = TestRide(**payload.model_dump())
    db.add(ride)
    db.commit()
    db.refresh(ride)
    return ride


@router.get("", response_model=list[TestRideOut])
def list_test_rides(db: Session = Depends(get_db), _admin=Depends(require_admin)):
    return db.query(TestRide).order_by(TestRide.preferred_date).all()
