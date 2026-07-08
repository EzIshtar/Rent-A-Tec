from database import SessionDep
from sqlmodel import select
from models import Customers, Bookings, Customer_Support_Tickets
from customer.customer_models import *
from sqlalchemy.orm import selectinload
from fastapi import APIRouter

#defining tag in swagger ui so it don't clutter
customer_router = APIRouter(
    prefix="/customer",
    tags=["Customer"]
)
#get methods

@customer_router.get("/read", response_model=list[CustomerRead])
def read_customers(session: SessionDep):
    statement = select(Customers)
    result = session.exec(statement).all()
    return result

@customer_router.get("/read/{customer_id}", response_model=list[CustomerRead])
def read_customers_by_customer_id(session: SessionDep, customer_id: int):
    statement = select(Customers).where(Customers.id == customer_id)
    result = session.exec(statement)
    return result

@customer_router.get("/booking", response_model=list[CustomerBookingRead])
def read_customers_bookings(session: SessionDep):
    statement = select(Customers).options(selectinload(Customers.cust_book))
    result = session.exec(statement)
    return result

@customer_router.get("/booking/{customer_id}", response_model=list[CustomerBookingRead])
def read_booking_by_customer_id(session: SessionDep, customer_id: int):
    statement = select(Customers).where(Customers.id == customer_id)
    result = session.exec(statement)
    return result

@customer_router.get("/invoice", response_model=list[CustomerInvoiceRead])
def read_customers_invoice(session: SessionDep):
    statement = select(Customers).options(selectinload(Customers.cust_book).selectinload(Bookings.book_inv))
    result = session.exec(statement)
    return result

@customer_router.get("/invoice/{customer_id}", response_model=list[CustomerInvoiceRead])
def read_invoice_by_customer(session: SessionDep, customer_id: int):
    statement = select(Customers).where(Customers.id == customer_id)
    result = session.exec(statement)
    return result

@customer_router.get("/review", response_model=list[CustomerReviewRead])
def read_customers_review(session: SessionDep):
    statement = select(Customers).options(selectinload(Customers.cust_book).selectinload(Bookings.book_rev))
    result = session.exec(statement)
    return result

@customer_router.get("/review/{customer_id}", response_model=list[CustomerReviewRead])
def read_review_by_customer(session: SessionDep, customer_id: int):
    statement = select(Customers).where(Customers.id == customer_id)
    result = session.exec(statement)
    return result

@customer_router.get("/support", response_model=list[CustomerTicketRead])
def read_customers_support(session: SessionDep):
    statement = select(Customers).options(selectinload(Customers.cust_sup))
    result = session.exec(statement)
    return result

@customer_router.get("/support/{customer_id}", response_model=list[CustomerTicketRead])
def read_support_by_customer(session: SessionDep, customer_id: int):
    statement = select(Customers).where(Customers.id == customer_id)
    result = session.exec(statement)
    return result

#post method

@customer_router.post("/create")
def create_customer(customerCreate: CreateCustomer,session: SessionDep):
    customer = Customers.model_validate(customerCreate)
    session.add(customer)
    session.commit()
    session.refresh(customer)
    return customer

@customer_router.post("/support/create")
def create_support(session: SessionDep, supportcreate: CreateTicket):
    support = Customer_Support_Tickets.model_validate(supportcreate)
    session.add(support)
    session.commit()
    session.refresh(support)
    return support

#update methods

@customer_router.patch("/update/{customer_id}")
def update_customer(updateCustomer: UpdateCustomer, session: SessionDep, customer_id: int):
    customer = session.get(Customers, customer_id)
    customer_data = updateCustomer.model_dump(exclude_unset=True)
    customer.sqlmodel_update(customer_data)
    session.add(customer)
    session.commit()
    session.refresh(customer)
    return customer

#delete methods

@customer_router.delete("/delete/{customer_id}")
def delete_customer(session: SessionDep, customer_id: int):
    customer = session.get(Customers, customer_id)
    session.delete(customer)
    session.commit()
    return {"deleted": customer}

@customer_router.delete("/support/delete/{id}")
def delete_support(session: SessionDep, id: int):
    support = session.get(Customer_Support_Tickets, id)
    session.delete(support)
    session.commit()
    return {"deleted": support}

