from database import SessionDep, app
from Others.others_models import *
from models import Reviews, Invoices, Bookings, Payment_Transactions, Technician_Payouts, Emergency_Requests
from sqlmodel import select
from fastapi import HTTPException

#create methods
@app.post("/reviews/create")
def create_review(session: SessionDep, reviewcreate: CreateReveiew):
    review = Reviews.model_validate(reviewcreate)

    booking = session.get(Bookings, review.booking_id)
    if booking.status != "Completed":
        raise HTTPException(status_code=409, detail="booking not completed")

    session.add(review)
    session.commit()
    session.refresh(review)
    return review

@app.post("/invoices/create")
def create_invoice(session: SessionDep, invoicecreate: CreateInvoice):
    invoice = Invoices.model_validate(invoicecreate)
    session.add(invoice)
    session.commit()
    session.refresh(invoice)
    return invoice

@app.post("/transactions/create")
def create_transaction(session: SessionDep, transactioncreate: CreateTranscation):
    transaction = Payment_Transactions.model_validate(transactioncreate)
    session.add(transaction)
    session.commit()
    session.refresh(transaction)
    return transaction

@app.post("/payouts/create")
def create_payout(session: SessionDep, payoutcreate: CreatePayout):
    payout = Technician_Payouts.model_validate(payoutcreate)
    session.add(payout)
    session.commit()
    session.refresh(payout)
    return payout

@app.post("/emergency/create")
def create_emergency(session: SessionDep, emergencyCreat: CreateEmergency):
    emergency = Emergency_Requests.model_validate(emergencyCreat)
    session.add(emergency)
    session.commit()
    session.refresh(emergency)
    return emergency


#get methods
@app.get("/reviews", response_model=list[ReadReview])
def read_review(session: SessionDep):
    statement = select(Reviews)
    result = session.exec(statement)
    return result

@app.get("/reviews/{review_id}", response_model=list[ReadReview])
def read_review_by_id(session: SessionDep,review_id: int):
    statement = select(Reviews).where(Reviews.id == review_id)
    result = session.exec(statement)
    return result

@app.get("/invoices", response_model=list[ReadInvoice])
def read_invoice(session: SessionDep):
    statement = select(Invoices)
    result = session.exec(statement)
    return result

@app.get("/invoices/{invoice_id}", response_model=list[ReadInvoice])
def read_invoice_by_id(session: SessionDep, invoice_id: int):
    statement = select(Invoices).where(Invoices.id == invoice_id)
    result = session.exec(statement)
    return result

@app.get("/transactions", response_model=list[ReadTranscation])
def read_transaction(session: SessionDep):
    statement = select(Payment_Transactions)
    result = session.exec(statement)
    return result

@app.get("/transactions/{transaction_id}", response_model=list[ReadTranscation])
def read_transaction_by_id(session: SessionDep, transaction_id: int):
    statement = select(Payment_Transactions).where(Payment_Transactions.id == transaction_id)
    result = session.exec(statement)
    return result

@app.get("/payouts", response_model=list[ReadPayout])
def read_payouts(session: SessionDep):
    statement = select(Technician_Payouts)
    result = session.exec(statement)
    return result

@app.get("/payouts/{payout_id}", response_model=list[ReadPayout])
def read_payouts_by_id(session: SessionDep, payout_id: int):
    statement = select(Technician_Payouts).where(Technician_Payouts.id == payout_id)
    result = session.exec(statement)
    return result

@app.get("/emergency", response_model=list[ReadEmergency])
def read_emergency_requests(session: SessionDep):
    statement = select(Emergency_Requests)
    result = session.exec(statement)
    return result

@app.get("/emergency/{emergency_id}", response_model=list[ReadEmergency])
def read_emergency_requests_by_id(session: SessionDep, emergency_id: int):
    statement = select(Emergency_Requests).where(Emergency_Requests.id == emergency_id)
    result = session.exec(statement)
    return result

#patch methods
@app.patch("/reviews/update/{review_id}")
def update_review(session: SessionDep, patchReview: UpdateReview, review_id: int):
    review = session.get(Reviews, review_id)
    review_data = patchReview.model_dump(exclude_unset=True)
    review.sqlmodel_update(review_data)
    session.add(review)
    session.commit()
    session.refresh(review)
    return review

@app.patch("/invoices/update/{invoice_id}")
def update_invoice(session: SessionDep, invoice_id: int, invoiceupdate: UpdateInvoice):
    invoice = session.get(Invoices, invoice_id)
    invoice_data = invoiceupdate.model_dump(exclude_unset=True)
    invoice.sqlmodel_update(invoice_data)

    booking = session.get(Bookings, invoice.booking_id)
    if booking is None:
        raise HTTPException(status_code=404, detail="booking not found")
    
    transaction = Payment_Transactions(
            invoice_id = invoice.id,
            paid_at_date = invoice.issued_at_date,
            paid_at_time = invoice.issued_at_time
    )

    tech_payout = Technician_Payouts(
        technician_id = invoice.inv_book.technician_id,
        amount_paid = invoice.total_amount,
        payout_date = invoice.issued_at_date
    )

    session.add(tech_payout)
    session.add(invoice)
    session.add(transaction)
    session.commit()
    session.refresh(invoice)
    return invoice

@app.patch("/emergency/update/{update_id}")
def update_emergency(session: SessionDep, update_id: int, emergencyupdate: UpdateEmergency):
    emergency = session.get(Emergency_Requests, update_id)
    emergency_data = emergencyupdate.model_dump(exclude_unset=True)
    emergency.sqlmodel_update(emergency_data)
    session.add(emergency)
    session.commit()
    session.refresh(emergency)
    return emergency

@app.get("/sum")
def sum_amount(session: SessionDep, sum: int):
    sum = 0
    statement = select(Invoices.total_amount)
    result += session.exec(statement)
    return result



#delete methods
@app.delete("/reviews/delete/{review_id}")
def delete_review(session: SessionDep, review_id: int):
    review = session.get(Reviews, review_id)
    session.delete(review)
    session.commit()
    return {"deleted": review}

@app.delete("/emergency/delete/{delete_id}")
def delete_emergency(session: SessionDep, delete_id: int):
    review = session.get(Emergency_Requests, delete_id)
    session.delete(review)
    session.commit()
    return {"deleted": review}

@app.delete("/invoice/delete/{invoice_id}")
def delete_invoice(session: SessionDep, invoice_id: int):
    invoice = session.get(Invoices, invoice_id)
    session.delete(invoice)
    session.commit()
    return {"deleted": invoice}