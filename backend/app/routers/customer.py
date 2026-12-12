from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from ..auth import get_current_user
from ..database import get_db
from ..models import Enquiry, TestRide, User

router = APIRouter(prefix="/api/customer", tags=["customer dashboard"])


@router.get("/dashboard")
def customer_dashboard(
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    enquiries = (
        db.query(Enquiry)
        .filter(Enquiry.email == user.email)
        .order_by(Enquiry.created_at.desc())
        .all()
    )
    test_rides = (
        db.query(TestRide)
        .filter(TestRide.email == user.email)
        .order_by(TestRide.preferred_date.desc())
        .all()
    )

    return {
        "profile": {
            "id": user.id,
            "name": user.name,
            "email": user.email,
            "role": user.role,
        },
        "enquiries": [
            {
                "id": item.id,
                "bike_id": item.bike_id,
                "message": item.message,
                "status": item.status,
                "created_at": item.created_at,
            }
            for item in enquiries
        ],
        "test_rides": [
            {
                "id": item.id,
                "bike_id": item.bike_id,
                "preferred_date": item.preferred_date,
                "showroom_location": item.showroom_location,
                "purchase_purpose": item.purchase_purpose,
                "status": item.status,
                "created_at": item.created_at,
            }
            for item in test_rides
        ],
        "counts": {
            "enquiries": len(enquiries),
            "test_rides": len(test_rides),
        },
    }
