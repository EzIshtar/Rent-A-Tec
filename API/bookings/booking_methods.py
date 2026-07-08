from database import SessionDep
from bookings.booking_models import *
from models import Bookings, Job_Addresses, Invoices, Booking_History_Logs, Customers, Technicians, Technician_skills, Categories
from fastapi import APIRouter, HTTPException
from sqlmodel import select
from sqlalchemy.orm import selectinload

bookings_router = APIRouter(prefix="/bookings", tags=["Bookings"])

#create methods
@bookings_router.post("/create_booking")
def create_booking(session: SessionDep, createbook: CreateBooking):
    booking = Bookings.model_validate(createbook)
    
    #check customer
    customer = session.get(Customers, booking.customer_id)
    if customer is None:
        raise HTTPException(status_code=404, detail="customer not found")
    
    #techician check
    technician = session.get(Technicians, booking.technician_id)
    if technician is None:
        raise HTTPException(status_code=404, detail="technician not found")
    elif technician.status == "Suspended" or technician.status == "Pending":
        raise HTTPException(status_code=403, detail="technician not active")
    
    #category check
    category = session.get(Categories, booking.category_id)
    if category is None:
        raise HTTPException(status_code=404, detail="category not found")

    #techskill checks
    tech_skill = select(Technician_skills).where(Technician_skills.category_id == category.id, Technician_skills.technician_id == technician.id)
    tech_skill_statement = session.exec(tech_skill).first()
    if tech_skill_statement is None:
        raise HTTPException(status_code=403, detail="technician does not have required skill")

    #time check
    time = select(Bookings).where(Bookings.scheduled_time == booking.scheduled_time, Bookings.technician_id == booking.technician_id, Bookings.booking_date == booking.booking_date)
    time_statement = session.exec(time).first()
    if time_statement is not None:
        raise HTTPException(status_code=409, detail="Booking time already occupied") 
    
    #duration check
    duration = select(Bookings).where(Bookings.technician_id == booking.technician_id, Bookings.booking_date == booking.booking_date)
    duration_statement = session.exec(duration)
    booking_time = booking.scheduled_time.hour * 60 + booking.scheduled_time.minute
    for t in duration_statement:
        t_time = t.scheduled_time.hour * 60 + t.scheduled_time.minute
        if abs(t_time - booking_time) < 100:
            raise HTTPException(status_code=409, detail="Booking time too close to another Booking")

    session.add(booking)
    session.commit()
    session.refresh(booking)
    return booking

@bookings_router.post("/add_address")
def add_address(session: SessionDep, addAddress: CreateAddress):
    address = Job_Addresses.model_validate(addAddress)
    session.add(address)
    session.commit()
    session.refresh(address)
    return address


#read methods
@bookings_router.get("/read_booking", response_model=list[ReadBooking])
def read_booking(session: SessionDep):
    statement = select(Bookings)
    result = session.exec(statement).all()
    return result

@bookings_router.get("/read_booking/{booking_id}", response_model=list[ReadBooking])
def read_booking(session: SessionDep, booking_id: int):
    statement = select(Bookings).where(Bookings.id == booking_id)
    result = session.exec(statement).all()
    return result

@bookings_router.get("/read_booking_status/{status}", response_model=list[ReadBooking])
def read_booking_by_status(session: SessionDep, status: str):
    statement = select(Bookings).options(selectinload(Bookings.book_tech)).where(Bookings.status == status)
    result = session.exec(statement).all()
    return result

@bookings_router.get("/read_addresses", response_model=list[ReadAddress])
def read_job_address(session: SessionDep):
    statement = select(Job_Addresses)
    result = session.exec(statement).all()
    return result

@bookings_router.get("/read_address/{address_id}", response_model=list[ReadAddress])
def read_job_address_by_id(session: SessionDep, address_id: int):
    statement = select(Job_Addresses).where(Job_Addresses.id == address_id)
    result = session.exec(statement).all()
    return result

@bookings_router.get("/read_booking_logs",response_model=list[ReadBookingHistory])
def read_booking_history(session: SessionDep):
    statement = select(Booking_History_Logs)
    result = session.exec(statement)
    return result

#patch methods
@bookings_router.patch("/update_booking/{booking_id}")
def update_booking_status(confirm: ConfirmBooking, session: SessionDep, booking_id: int):
    booking = session.get(Bookings, booking_id)
    booking_data = confirm.model_dump(exclude_unset=True)
    old = booking.status
    booking.sqlmodel_update(booking_data)

    #creatin log
    bookin_status = select(Bookings).where(Bookings.id == booking.id)
    booking_status_statement = session.exec(bookin_status).first()
    if booking_status_statement is None:
        raise HTTPException(status_code=404, detail="booking not found")
    
    new = booking.status

    history = Booking_History_Logs(
        booking_id = booking.id,
        changed_by = booking_status_statement.book_tech.name,
        old_status = old,
        new_status = new,
        updated_at_date = booking.booking_date,
        updated_at_time = booking.scheduled_time
    )

    if new == "Completed":
        invoice = Invoices(
            booking_id = booking.id,
            total_amount = booking_status_statement.book_tech.base_service_fee,
            payment_status = "Not Paid",
            issued_at_date= booking.booking_date,
            issued_at_time = booking.scheduled_time
        )
        session.add(invoice)

    session.add(booking)
    session.add(history)
    session.commit()
    session.refresh(booking)
    return booking

@bookings_router.patch("/update_address/{address_id}")
def update_job_address(address: updateAddress, session: SessionDep, address_id: int):
    job_address = session.get(Job_Addresses, address_id)
    job_address_data = address.model_dump(exclude_unset=True)
    job_address.sqlmodel_update(job_address_data)
    session.add(job_address)
    session.commit()
    session.refresh(job_address)
    return job_address

#delete methods
@bookings_router.delete("/delete_booking/{booking_id}")
def delete_booking(session: SessionDep, booking_id: int):
    booking = session.get(Bookings, booking_id)
    session.delete(booking)
    session.commit()
    return {"deleted": booking}

@bookings_router.delete("/delete_address/{address_id}")
def delete_job_address(session: SessionDep, address_id: int):
    job_address = session.get(Job_Addresses, address_id)
    session.delete(job_address)
    session.commit()
    return {"deleted": job_address}

@bookings_router.delete("/delete/{history_id}")
def delete_booking_history(session: SessionDep, history_id: int):
    history = session.get(Booking_History_Logs, history_id)
    session.delete(history)
    session.commit()
    return {"deleted": history}