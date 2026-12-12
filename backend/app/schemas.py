from datetime import datetime
from pydantic import BaseModel, EmailStr, Field


class BrandBase(BaseModel):
    name: str = Field(min_length=2, max_length=100)
    logo: str | None = None
    description: str | None = None


class BrandCreate(BrandBase):
    pass


class BrandOut(BrandBase):
    id: int
    model_config = {"from_attributes": True}


class BikeBase(BaseModel):
    brand_id: int
    name: str = Field(min_length=2, max_length=150)
    model_code: str | None = None
    price: float = Field(gt=0)
    range_km: int = Field(gt=0)
    battery_kwh: float = Field(gt=0)
    charging_time: str
    top_speed: int = Field(gt=0)
    warranty: str
    image_url: str
    description: str
    is_featured: bool = False
    stock: int = Field(ge=0)


class BikeCreate(BikeBase):
    pass


class BikeUpdate(BaseModel):
    name: str | None = None
    price: float | None = Field(default=None, gt=0)
    range_km: int | None = Field(default=None, gt=0)
    battery_kwh: float | None = Field(default=None, gt=0)
    charging_time: str | None = None
    top_speed: int | None = Field(default=None, gt=0)
    warranty: str | None = None
    image_url: str | None = None
    description: str | None = None
    is_featured: bool | None = None
    stock: int | None = Field(default=None, ge=0)


class BikeOut(BikeBase):
    id: int
    created_at: datetime
    brand: BrandOut
    model_config = {"from_attributes": True}


class RegisterIn(BaseModel):
    name: str = Field(min_length=2, max_length=150)
    email: EmailStr
    password: str = Field(min_length=8)


class LoginIn(BaseModel):
    email: EmailStr
    password: str


class TokenOut(BaseModel):
    access_token: str
    token_type: str = "bearer"
    role: str
    name: str


class EnquiryIn(BaseModel):
    name: str = Field(min_length=2, max_length=150)
    email: EmailStr
    phone: str = Field(min_length=7, max_length=30)
    bike_id: int | None = None
    message: str = Field(min_length=5, max_length=2000)


class EnquiryOut(EnquiryIn):
    id: int
    status: str
    created_at: datetime
    model_config = {"from_attributes": True}


class TestRideIn(BaseModel):
    name: str = Field(min_length=2, max_length=150)
    email: EmailStr
    phone: str = Field(min_length=7, max_length=30)
    bike_id: int
    preferred_date: datetime
    showroom_location: str = Field(min_length=2, max_length=150)
    purchase_purpose: str = Field(min_length=2, max_length=100)


class TestRideOut(TestRideIn):
    id: int
    status: str
    created_at: datetime
    model_config = {"from_attributes": True}


class ChatIn(BaseModel):
    message: str = Field(min_length=1, max_length=2000)
    conversation_id: str | None = None
    budget: float | None = Field(default=None, gt=0)


class ShowroomOut(BaseModel):
    id: int
    city: str
    name: str
    address: str
    phone: str | None = None
    map_url: str
    model_config = {"from_attributes": True}


class SaleIn(BaseModel):
    bike_id: int
    quantity: int = Field(default=1, ge=1)
    sale_price: float = Field(gt=0)
    showroom_id: int | None = None
    employee_id: int | None = None


class EmployeeIn(BaseModel):
    showroom_id: int
    name: str = Field(min_length=2, max_length=150)
    role: str = Field(min_length=2, max_length=100)
    email: EmailStr
    phone: str | None = Field(default=None, max_length=30)
    status: str = "active"


class EmployeeOut(EmployeeIn):
    id: int
    model_config = {"from_attributes": True}
