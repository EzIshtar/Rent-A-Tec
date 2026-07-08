from sqlmodel import SQLModel
from datetime import date, datetime, time

#get models
class CustomerRead(SQLModel):
    id: int | None
    name: str
    email: str
    phone: int
    joined_date: date

class BookingRead(SQLModel):
    id: int
    booking_date: date
    scheduled_time: time
    status: str


class CustomerBookingRead(SQLModel):
    id: int | None
    name: str

    cust_book: list["BookingRead"]

class InvoiceRead(SQLModel):
    id: int | None 
    total_amount: int
    payment_status: str
    issued_at: time

class BookingInvoiceRead(SQLModel):
    id: int | None
    scheduled_time: time
    status: str

    book_inv: InvoiceRead | None = None

class CustomerInvoiceRead(SQLModel):
    id: int | None
    name: str

    cust_book: list["BookingInvoiceRead"]

class ReviewRead(SQLModel):
    id: int | None
    rating: int
    review_text: str
    created_at: datetime

class BookingReviewRead(SQLModel):
    id: int | None
    scheduled_time: time
    status: str

    book_rev: ReviewRead | None = None

class CustomerReviewRead(SQLModel):
    id: int | None
    name: str

    cust_book: list["BookingReviewRead"]

class TicketRead(SQLModel):
    id: int | None
    description: str
    issued_at: datetime

class CustomerTicketRead(SQLModel):
    id: int | None
    name: str

    cust_sup: list["TicketRead"]

#post models

class CreateCustomer(SQLModel):
    name: str
    email: str
    phone: int
    joined_date: date

class CreateTicket(SQLModel):
    customer_id: int
    booking_id: int 
    description: str
    issued_at: datetime

#update models

class UpdateCustomer(SQLModel):
    name: str | None = None
    email: str | None = None
    phone: int | None = None