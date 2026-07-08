from sqlmodel import SQLModel
from datetime import time, datetime, date

#create
class CreateTechnician(SQLModel):
    name: str
    email: str
    phone: int
    base_service_fee: int
    status: str

class CreateEquipment(SQLModel):
    technician_id: int
    tool_name: str

class AssignSkillTechnician1(SQLModel):
    technician_id: int
    category_id: int

class CreateAvailabilitySlot(SQLModel):
    technician_id: int
    day_of_week: str
    start_time: time
    end_time: time

#get models
class TechnicianRead(SQLModel):
    id: int | None 
    name: str
    email: str
    phone: int
    base_service_fee: int
    status: str 

class CategoryRead(SQLModel):
    id: int
    category_name: str
    description: str

class SkillRead(SQLModel):
    cat: CategoryRead

class TechnicianSkillRead(SQLModel):
    id: int
    name: str
    tech_skill: list["SkillRead"]

class AvailabilityRead(SQLModel):
    day_of_week: str
    start_time: time
    end_time: time

class TechnicianAvailabilityRead(SQLModel):
    id: int
    name: str
    base_service_fee: int

    avail: list["AvailabilityRead"]

class ReviewRead(SQLModel):
    rating: int
    review_text: str
    created_at: datetime

class BookingReviewRead(SQLModel):
    book_rev: ReviewRead | None = None

class TechnicianReviewRead(SQLModel):
    id: int
    name: str
    tech_book: list["BookingReviewRead"]

class PayoutRead(SQLModel):
    amount_paid: int
    payout_date: date

class TechnicianPayoutRead(SQLModel):
    id: int
    name: str

    tech_pay: list["PayoutRead"]

class ReadEquipment(SQLModel):
    id: int
    technician_id: int 
    tool_name: str

#update models

class TechnicianContactUpdate(SQLModel):
    email: str | None = None
    phone: int | None = None

class TechnicianFeeUpdate(SQLModel):
    base_service_fee: int

class TechincianStatusUpdate(SQLModel):
    status: str

class UpdateAvailabilitySlot(SQLModel):
    day_of_week: str
    start_time: time
    end_time: time

class ReadBookings(SQLModel):
    id: int
    booking_date: date
    scheduled_time: time
    status: str

class TechnicianBookings(SQLModel):
    id: int
    name: str

    tech_book: list["ReadBookings"]