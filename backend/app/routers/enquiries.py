from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from ..auth import require_admin
from ..database import get_db
from ..models import Enquiry
from ..schemas import EnquiryIn, EnquiryOut

router = APIRouter(prefix="/api/enquiries", tags=["enquiries"])


@router.post("", response_model=EnquiryOut, status_code=201)
def create_enquiry(payload: EnquiryIn, db: Session = Depends(get_db)):
    enquiry = Enquiry(**payload.model_dump())
    db.add(enquiry)
    db.commit()
    db.refresh(enquiry)
    return enquiry


@router.get("", response_model=list[EnquiryOut])
def list_enquiries(db: Session = Depends(get_db), _admin=Depends(require_admin)):
    return db.query(Enquiry).order_by(Enquiry.created_at.desc()).all()
