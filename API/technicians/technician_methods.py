from database import SessionDep
from sqlmodel import select
from models import Technicians, Technician_skills, Bookings, Availability_Slots, Technician_Equipment
from technicians.technician_models import *
from sqlalchemy.orm import selectinload
from fastapi import APIRouter

technician_router = APIRouter(
    prefix="/technician",
    tags=["Technicians"]
)

#post
@technician_router.post("/create")
def create_technician(technicianCreate: CreateTechnician, session: SessionDep):
    technician = Technicians.model_validate(technicianCreate)
    session.add(technician)
    session.commit()
    session.refresh(technician)
    return technician

@technician_router.post("/assignskill")
def assign_technician_skill(skill: AssignSkillTechnician1, session: SessionDep):
    technician = Technician_skills.model_validate(skill)
    session.add(technician)
    session.commit()
    session.refresh(technician)
    return technician

@technician_router.post("/createslot")
def assign_technician_new_time_slot(slot: CreateAvailabilitySlot, session: SessionDep):
    technician = Availability_Slots.model_validate(slot)
    session.add(technician)
    session.commit()
    session.refresh(technician)
    return technician

@technician_router.post("/equipment/create")
def create_equipment(session: SessionDep, equipment_create: CreateEquipment):
    emergency = Technician_Equipment.model_validate(equipment_create)
    session.add(emergency)
    session.commit()
    session.refresh(emergency)
    return emergency

#get methods
@technician_router.get("/read", response_model=list[TechnicianRead])
def read_technicians(session: SessionDep):
    statement = select(Technicians)
    result = session.exec(statement).all()
    return result

@technician_router.get("/read/{technician_id}",response_model=list[TechnicianRead])
def read_technician_by_technician_id(session: SessionDep, technician_id: int):
    statement= select(Technicians).where(Technicians.id == technician_id)
    result = session.exec(statement)
    return result

@technician_router.get("/technician_skill", response_model=list[TechnicianSkillRead])
def read_technician_skills(session: SessionDep):
    statement = select(Technicians).options(selectinload(Technicians.tech_skill).selectinload(Technician_skills.cat))
    result = session.exec(statement)
    return result

@technician_router.get("/technician_skill/{technician_id}",response_model=list[TechnicianSkillRead])
def read_technician_skill_by_id(session: SessionDep, technician_id: int):
    statement= select(Technicians).where(Technicians.id == technician_id)
    result = session.exec(statement)
    return result

@technician_router.get("/availability", response_model=list[TechnicianAvailabilityRead])
def read_technician_availability_slots(session: SessionDep):
    statement = select(Technicians).options(selectinload(Technicians.avail))
    result = session.exec(statement)
    return result

@technician_router.get("/availability/{technician_id}",response_model=list[TechnicianAvailabilityRead])
def read_technician_availability_slots_by_id(session: SessionDep, technician_id: int):
    statement= select(Technicians).where(Technicians.id == technician_id)
    result = session.exec(statement)
    return result

@technician_router.get("/review", response_model=list[TechnicianReviewRead])
def read_technician_reviews(session: SessionDep):
    statement = select(Technicians).options(selectinload(Technicians.tech_book).selectinload(Bookings.book_rev))
    result = session.exec(statement)
    return result

@technician_router.get("/review/{technician_id}",response_model=list[TechnicianReviewRead])
def read_technician_reviews_by_id(session: SessionDep, technician_id: int):
    statement= select(Technicians).where(Technicians.id == technician_id)
    result = session.exec(statement)
    return result

@technician_router.get("/payout", response_model=list[TechnicianPayoutRead])
def read_technician_payouts(session: SessionDep):
    statement = select(Technicians).options(selectinload(Technicians.tech_pay))
    result = session.exec(statement)
    return result

@technician_router.get("/payout/{technician_id}",response_model=list[TechnicianPayoutRead])
def read_technician_payouts_by_id(session: SessionDep, technician_id: int):
    statement= select(Technicians).where(Technicians.id == technician_id)
    result = session.exec(statement)
    return result

@technician_router.get("/bookings", response_model=list[TechnicianBookings])
def read_technician_bookings(session: SessionDep):
    statement = select(Technicians).options(selectinload(Technicians.tech_book))
    result = session.exec(statement)
    return result

@technician_router.get("/bookings/{technician_id}",response_model=list[TechnicianBookings])
def read_technician_bookings_by_id(session: SessionDep, technician_id: int):
    statement= select(Technicians).where(Technicians.id == technician_id)
    result = session.exec(statement)
    return result

@technician_router.get("/equpiment", response_model=list[ReadEquipment])
def read_equipment(session: SessionDep):
    statement = select(Technician_Equipment)
    result = session.exec(statement)
    return result

@technician_router.get("/equipment/{technician_id}",response_model=list[ReadEquipment])
def read_technician_bookings_by_id(session: SessionDep, technician_id: int):
    statement= select(Technician_Equipment).where(Technicians.id == technician_id)
    result = session.exec(statement)
    return result


#udpate endpoints
@technician_router.patch("/update/contacts/{technician_id}")
def update_technician_contacts(contact: TechnicianContactUpdate, session: SessionDep, technician_id: int):
    technician = session.get(Technicians, technician_id)
    technician_data = contact.model_dump(exclude_unset=True)
    technician.sqlmodel_update(technician_data)
    session.add(technician)
    session.commit()
    session.refresh(technician)
    return technician

@technician_router.patch("/update/fee/{technician_id}")
def update_technician_fee(contact: TechnicianFeeUpdate, session: SessionDep, technician_id: int):
    technician = session.get(Technicians, technician_id)
    technician_data = contact.model_dump(exclude_unset=True)
    technician.sqlmodel_update(technician_data)
    session.add(technician)
    session.commit()
    session.refresh(technician)
    return technician

@technician_router.patch("/update/status/{technician_id}")
def update_technician_status(contact: TechincianStatusUpdate, session: SessionDep, technician_id: int):
    technician = session.get(Technicians, technician_id)
    technician_data = contact.model_dump(exclude_unset=True)
    technician.sqlmodel_update(technician_data)
    session.add(technician)
    session.commit()
    session.refresh(technician)
    return technician

@technician_router.patch("/availability/update/{availability_id}")
def update_availability_slot(slot: UpdateAvailabilitySlot, session: SessionDep, availability_id: int):
    technician = session.get(Availability_Slots, availability_id)
    technician_data = slot.model_dump(exclude_unset=True)
    technician.sqlmodel_update(technician_data)
    session.add(technician)
    session.commit()
    session.refresh(technician)
    return technician

#delete
@technician_router.delete("/delete/{technician_id}")
def delete_technician(session: SessionDep, technician_id: int):
    technician = session.get(Technicians, technician_id)
    session.delete(technician)
    session.commit()
    return {"deleted": technician}

@technician_router.delete("/delete/availabilityslot/{availability_id}")
def delete_availability_slot(session: SessionDep, availability_id: int):
    slot = session.get(Availability_Slots, availability_id)
    session.delete(slot)
    session.commit()
    return {"deleted": slot}

