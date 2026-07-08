from sqlmodel import SQLModel
from datetime import datetime, date, time

#create
class CreateReveiew(SQLModel):
    booking_id: int 
    rating: int
    review_text: str
    created_at: datetime

class CreateInvoice(SQLModel):
    booking_id: int
    total_amount: int
    payment_status: str
    issued_at_date: date
    issued_at_time: time

class CreateTranscation(SQLModel):
    invoice_id: int 
    paid_at_time: time
    paid_at_date: date

class CreatePayout(SQLModel):
    technician_id: int
    amount_paid: int
    payout_date: date

class CreateEmergency(SQLModel):
    customer_id: int
    category_id: int
    description: str
    status: str

#read
class ReadReview(SQLModel):
    id: int | None = None
    booking_id: int | None = None
    rating: int
    review_text: str
    created_at: datetime

class ReadInvoice(SQLModel):
    id: int | None
    booking_id: int
    total_amount: int
    payment_status: str
    issued_at_date: date
    issued_at_time: time

class ReadTranscation(SQLModel):
    id: int
    invoice_id: int
    paid_at_time: time
    paid_at_date: date

class ReadPayout(SQLModel):
    id: int
    technician_id: int 
    amount_paid: int
    payout_date: date

class ReadEmergency(SQLModel):
    id: int | None = None
    customer_id: int
    category_id: int
    description: str
    status: str

#updates
class UpdateReview(SQLModel):
    rating: int
    review_text: str

class UpdateInvoice(SQLModel):
    payment_status: str

class UpdateEmergency(SQLModel):
    status: str