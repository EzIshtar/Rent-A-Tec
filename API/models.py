from sqlmodel import Field, SQLModel, Relationship
from datetime import date, time, datetime
from sqlalchemy.types import NUMERIC
from decimal import Decimal

class Customers(SQLModel, table = True):
    id: int | None = Field(primary_key=True, default=None)
    name: str
    email: str
    phone: int
    joined_date: date

    cust_book: list["Bookings"] = Relationship(back_populates="book_cust")
    cust_emer: "Emergency_Requests" = Relationship(back_populates="emer_cust")
    cust_sup: list["Customer_Support_Tickets"] = Relationship(back_populates="sup_cust")

class Technicians(SQLModel, table = True):
    id: int | None = Field(primary_key=True, default=None)
    name: str
    email: str
    phone: int
    base_service_fee: int
    status: str = Field(default="Pending Approval")

    tech_skill: list["Technician_skills"] = Relationship(back_populates="tech")
    avail: list["Availability_Slots"] = Relationship(back_populates="av_slot")
    tech_book: list["Bookings"] = Relationship(back_populates="book_tech")
    tech_pay: list["Technician_Payouts"] = Relationship(back_populates="pay_tech")
    tech_equip: list["Technician_Equipment"] = Relationship(back_populates="equip_tech")

class Technician_skills(SQLModel, table=True):
    id: int | None = Field(primary_key=True, default=None)
    technician_id: int = Field(foreign_key="technicians.id", ondelete="CASCADE")
    category_id: int = Field(foreign_key="categories.id", ondelete="CASCADE")

    tech: "Technicians" = Relationship(back_populates="tech_skill")
    cat: "Categories" = Relationship(back_populates="cat_skill")

class Categories(SQLModel, table = True):
    id: int | None = Field(primary_key=True, default=None)
    category_name: str
    description: str

    cat_skill: "Technician_skills" = Relationship(back_populates="cat")
    cat_book: "Bookings" = Relationship(back_populates="book_cat")
    cat_emer: "Emergency_Requests" = Relationship(back_populates="emer_cat")

class Availability_Slots(SQLModel, table = True):
    id: int | None = Field(primary_key=True, default=None)
    technician_id: int = Field(foreign_key="technicians.id", ondelete="CASCADE")
    day_of_week: str
    start_time: time
    end_time: time

    av_slot: "Technicians" = Relationship(back_populates="avail")

class Bookings(SQLModel, table = True):
    id: int | None = Field(primary_key=True, default=None)
    customer_id: int = Field(foreign_key="customers.id", ondelete="CASCADE")
    technician_id: int = Field(foreign_key="technicians.id", ondelete="CASCADE")
    category_id: int = Field(foreign_key="categories.id", ondelete="CASCADE")
    booking_date: date = Field(default=date.today())
    scheduled_time: time = Field(default=datetime.now().time())
    status: str

    book_cust: "Customers" = Relationship(back_populates="cust_book")
    book_tech: "Technicians" = Relationship(back_populates="tech_book")
    book_cat: "Categories" = Relationship(back_populates="cat_book")
    book_addr: "Job_Addresses" = Relationship(back_populates="addr_book")
    book_rev: "Reviews" = Relationship(back_populates="rev_book")
    book_inv: "Invoices" = Relationship(back_populates="inv_book")
    book_sup: "Customer_Support_Tickets" = Relationship(back_populates="sup_book")

class Job_Addresses(SQLModel, table = True):
    id: int | None = Field(primary_key=True, default=None)
    booking_id: int = Field(foreign_key="bookings.id", ondelete="CASCADE")
    street_address: str
    city: str
    postal_code: str

    addr_book: "Bookings" = Relationship(back_populates="book_addr")

class Booking_History_Logs(SQLModel, table = True):
    id: int | None = Field(primary_key=True, default=None)
    booking_id: int = Field(foreign_key="bookings.id")
    changed_by: str
    old_status: str
    new_status: str
    updated_at_date: date = Field(default=date.today())
    updated_at_time: time = Field(default=datetime.now().time())

class Reviews(SQLModel, table=True):
    id: int | None = Field(primary_key=True, default=None)
    booking_id: int = Field(foreign_key="bookings.id", ondelete="CASCADE")
    rating: int
    review_text: str
    created_at: datetime = Field(default=datetime.now())

    rev_book: "Bookings" = Relationship(back_populates="book_rev")

class Invoices(SQLModel, table=True):
    id: int | None = Field(primary_key=True, default=None)
    booking_id: int = Field(foreign_key="bookings.id", ondelete="CASCADE")
    total_amount: int
    payment_status: str
    issued_at_date: date = Field(default=date.today())
    issued_at_time: time = Field(default=datetime.now().time())

    inv_book: "Bookings" = Relationship(back_populates="book_inv")
    inv_pay: "Payment_Transactions" = Relationship(back_populates="pay_inv")

class Payment_Transactions(SQLModel, table=True):
    id: int | None = Field(primary_key=True, default=None)
    invoice_id: int = Field(foreign_key="invoices.id", ondelete="CASCADE")
    paid_at_date: date = Field(default=date.today())
    paid_at_time: time = Field(default=datetime.now().time())

    pay_inv: "Invoices" = Relationship(back_populates="inv_pay")

class Technician_Payouts(SQLModel, table=True):
    id: int | None = Field(primary_key=True, default=None)
    technician_id: int = Field(foreign_key="technicians.id", ondelete="CASCADE")
    amount_paid: int
    payout_date: date

    pay_tech: "Technicians" = Relationship(back_populates="tech_pay")

class Emergency_Requests(SQLModel, table=True):
    id: int | None = Field(primary_key=True, default=None)
    customer_id: int = Field(foreign_key="customers.id", ondelete="CASCADE")
    category_id: int = Field(foreign_key="categories.id", ondelete="CASCADE")
    description: str
    status: str

    emer_cust: "Customers" = Relationship(back_populates="cust_emer")
    emer_cat: "Categories" = Relationship(back_populates="cat_emer") 

class Technician_Equipment(SQLModel, table=True):
    id: int | None = Field(primary_key=True, default=None)
    technician_id: int = Field(foreign_key="technicians.id", ondelete="CASCADE")
    tool_name: str

    equip_tech: "Technicians" = Relationship(back_populates="tech_equip")

class Customer_Support_Tickets(SQLModel, table=True):
    id: int | None = Field(primary_key=True, default=None)
    customer_id: int = Field(foreign_key="customers.id", ondelete="CASCADE")
    booking_id: int = Field(foreign_key="bookings.id", ondelete="CASCADE")
    description: str
    issued_at: datetime = Field(default=datetime.now())

    sup_cust: "Customers" = Relationship(back_populates="cust_sup")
    sup_book: "Bookings" = Relationship(back_populates="book_sup")

class Promo_Codes(SQLModel, table=True):
    id: int | None = Field(primary_key=True, default=None)
    code: str
    discount_percentage: Decimal = Field(sa_type=NUMERIC(precision=5, scale=2))
    expiry_date: date






    
