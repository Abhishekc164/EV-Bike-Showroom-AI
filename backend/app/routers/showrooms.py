from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import Showroom
from ..schemas import ShowroomOut

router = APIRouter(prefix="/api/showrooms", tags=["showrooms"])


@router.get("", response_model=list[ShowroomOut])
def list_showrooms(
    db: Session = Depends(get_db),
    city: str | None = Query(default=None),
):
    query = db.query(Showroom)
    if city:
        query = query.filter(Showroom.city.ilike(f"%{city}%"))
    return query.order_by(Showroom.city, Showroom.name).all()
