from database import app
from customer.customer_methods import *
from technicians.technician_methods import *
from bookings.booking_methods import *
from Others.others_methods import *
from fastapi.middleware.cors import CORSMiddleware

origins = [
    "http://127.0.0.1:5500",
    "http://localhost:5500",
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(customer_router)
app.include_router(technician_router)
app.include_router(bookings_router)



