from sqlmodel import SQLModel
from datetime import date, time, datetime

#create
class CreateBooking(SQLModel):
    customer_id: int
    technician_id: int
    category_id: int
    booking_date: date
    scheduled_time: time
    status: str

class  CreateAddress(SQLModel):
    booking_id: int
    street_address: str
    city: str
    postal_code: str


class ReadBookingTech(SQLModel):
    name: str
#read
class ReadBooking(SQLModel):
    id: int
    customer_id: int 
    technician_id: int
    category_id: int 
    booking_date: date 
    scheduled_time: time
    status: str

    book_tech: "ReadBookingTech"

class ReadAddress(SQLModel):
    id: int | None 
    booking_id: int 
    street_address: str
    city: str
    postal_code: str

class ReadBookingHistory(SQLModel):
    id: int
    booking_id: int 
    changed_by: str
    old_status: str
    new_status: str
    updated_at_date: date
    updated_at_time: time

#update
class ConfirmBooking(SQLModel):
    status: str

class updateAddress(SQLModel):
    booking_id: int | None = None
    street_address: str | None = None
    city: str | None = None
    postal_code: str | None = None