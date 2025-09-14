from fastapi import FastAPI, APIRouter, HTTPException, Depends, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from fastapi.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from pydantic import BaseModel, Field, EmailStr
from typing import List, Optional, Dict, Any
from datetime import datetime, timedelta, timezone
from passlib.context import CryptContext
from jose import JWTError, jwt
import os
import uuid
import logging
from pathlib import Path
from dotenv import load_dotenv

# Load environment variables
ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# Security
SECRET_KEY = os.getenv("JWT_SECRET", "your-secret-key-here-make-it-strong")
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 30

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
security = HTTPBearer()

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ.get('DB_NAME', 'college_club_management')]

app = FastAPI(title="College Club Management System", version="1.0.0")
api_router = APIRouter(prefix="/api")

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Pydantic Models
class UserBase(BaseModel):
    name: str
    email: EmailStr
    student_id: Optional[str] = None
    department: Optional[str] = None
    role: str = "student"

class UserCreate(UserBase):
    password: str

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class User(UserBase):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    is_blocked: bool = False
    clubs: List[str] = []
    events_registered: List[str] = []
    saved_events: List[str] = []
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class UserResponse(BaseModel):
    id: str
    name: str
    email: str
    student_id: Optional[str]
    department: Optional[str]
    role: str
    is_blocked: bool
    clubs: List[str]
    events_registered: List[str]
    saved_events: List[str]
    created_at: datetime

class EventBase(BaseModel):
    title: str
    description: str
    date: str
    time: str
    location: str
    club: str
    image: Optional[str] = ""

class EventCreate(EventBase):
    pass

class Event(EventBase):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    highlights: List[str] = []
    interested: List[str] = []
    status: str = "open"
    created_by: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class EventResponse(BaseModel):
    id: str
    title: str
    description: str
    date: str
    time: str
    location: str
    club: str
    image: Optional[str]
    highlights: List[str]
    interested: List[str]
    status: str
    created_by: str
    created_at: datetime

class ClubBase(BaseModel):
    name: str
    description: str
    category: str
    color: str = "from-blue-500 to-cyan-500"
    logo: Optional[str] = ""

class ClubCreate(ClubBase):
    pass

class Club(ClubBase):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    members: List[str] = []
    events: List[str] = []
    created_by: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class ClubResponse(BaseModel):
    id: str
    name: str
    description: str
    category: str
    color: str
    logo: Optional[str]
    members: List[str]
    events: List[str]
    created_by: str
    created_at: datetime
    is_member: Optional[bool] = False

class Token(BaseModel):
    access_token: str
    token_type: str
    user: UserResponse

# Utility functions
def verify_password(plain_password, hashed_password):
    return pwd_context.verify(plain_password, hashed_password)

def get_password_hash(password):
    return pwd_context.hash(password)

def create_access_token(data: dict, expires_delta: Optional[timedelta] = None):
    to_encode = data.copy()
    if expires_delta:
        expire = datetime.now(timezone.utc) + expires_delta
    else:
        expire = datetime.now(timezone.utc) + timedelta(minutes=15)
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        token = credentials.credentials
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        user_id: str = payload.get("sub")
        if user_id is None:
            raise credentials_exception
    except JWTError:
        raise credentials_exception
    
    user = await db.users.find_one({"id": user_id})
    if user is None:
        raise credentials_exception
    return User(**user)

def require_role(allowed_roles: List[str]):
    def role_checker(current_user: User = Depends(get_current_user)):
        if current_user.role not in allowed_roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Not enough permissions"
            )
        return current_user
    return role_checker

# Auth endpoints
@api_router.post("/auth/register", response_model=Token)
async def register(user_data: UserCreate):
    # Check if user exists
    existing_user = await db.users.find_one({"email": user_data.email})
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email already registered"
        )
    
    # Check if student ID exists
    if user_data.student_id:
        existing_student = await db.users.find_one({"student_id": user_data.student_id})
        if existing_student:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Student ID already exists"
            )
    
    # Determine role based on email
    role = "student"
    if "admin" in user_data.email.lower():
        role = "admin"
    elif "dsw" in user_data.email.lower():
        role = "dsw"
    
    # Create user
    hashed_password = get_password_hash(user_data.password)
    user = User(
        name=user_data.name,
        email=user_data.email,
        student_id=user_data.student_id,
        department=user_data.department,
        role=role
    )
    
    user_dict = user.dict()
    user_dict["password"] = hashed_password
    
    await db.users.insert_one(user_dict)
    
    # Create access token
    access_token_expires = timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = create_access_token(
        data={"sub": user.id}, expires_delta=access_token_expires
    )
    
    user_response = UserResponse(**user.dict())
    
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user": user_response
    }

@api_router.post("/auth/login", response_model=Token)
async def login(user_credentials: UserLogin):
    user = await db.users.find_one({"email": user_credentials.email})
    if not user or not verify_password(user_credentials.password, user["password"]):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    if user.get("is_blocked", False):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Account has been blocked. Please contact administrator."
        )
    
    access_token_expires = timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = create_access_token(
        data={"sub": user["id"]}, expires_delta=access_token_expires
    )
    
    user_response = UserResponse(**{k: v for k, v in user.items() if k != "password"})
    
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user": user_response
    }

@api_router.get("/auth/me", response_model=UserResponse)
async def get_current_user_profile(current_user: User = Depends(get_current_user)):
    return UserResponse(**current_user.dict())

# Events endpoints
@api_router.get("/events")
async def get_events():
    events = await db.events.find().to_list(1000)
    return {"events": [EventResponse(**{k: v for k, v in event.items() if k != "_id"}) for event in events]}

@api_router.get("/events/{event_id}", response_model=EventResponse)
async def get_event(event_id: str):
    event = await db.events.find_one({"id": event_id})
    if not event:
        raise HTTPException(status_code=404, detail="Event not found")
    return EventResponse(**{k: v for k, v in event.items() if k != "_id"})

@api_router.post("/events", response_model=EventResponse)
async def create_event(event_data: EventCreate, current_user: User = Depends(require_role(["admin", "dsw"]))):
    event = Event(**event_data.dict(), created_by=current_user.id)
    await db.events.insert_one(event.dict())
    return EventResponse(**event.dict())

@api_router.put("/events/{event_id}", response_model=EventResponse)
async def update_event(event_id: str, event_data: EventCreate, current_user: User = Depends(require_role(["admin", "dsw"]))):
    event = await db.events.find_one({"id": event_id})
    if not event:
        raise HTTPException(status_code=404, detail="Event not found")
    
    updated_data = event_data.dict()
    await db.events.update_one({"id": event_id}, {"$set": updated_data})
    
    updated_event = await db.events.find_one({"id": event_id})
    return EventResponse(**{k: v for k, v in updated_event.items() if k != "_id"})

@api_router.delete("/events/{event_id}")
async def delete_event(event_id: str, current_user: User = Depends(require_role(["admin", "dsw"]))):
    result = await db.events.delete_one({"id": event_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Event not found")
    return {"message": "Event deleted successfully"}

@api_router.post("/events/{event_id}/register")
async def register_for_event(event_id: str, current_user: User = Depends(get_current_user)):
    event = await db.events.find_one({"id": event_id})
    if not event:
        raise HTTPException(status_code=404, detail="Event not found")
    
    # Add user to event's interested list
    await db.events.update_one(
        {"id": event_id},
        {"$addToSet": {"interested": current_user.id}}
    )
    
    # Add event to user's registered events
    await db.users.update_one(
        {"id": current_user.id},
        {"$addToSet": {"events_registered": event_id}}
    )
    
    return {"message": "Successfully registered for event"}

@api_router.post("/events/{event_id}/save")
async def save_event(event_id: str, current_user: User = Depends(get_current_user)):
    event = await db.events.find_one({"id": event_id})
    if not event:
        raise HTTPException(status_code=404, detail="Event not found")
    
    await db.users.update_one(
        {"id": current_user.id},
        {"$addToSet": {"saved_events": event_id}}
    )
    
    return {"message": "Event saved successfully"}

# Clubs endpoints
@api_router.get("/clubs")
async def get_clubs(current_user: Optional[User] = Depends(get_current_user)):
    clubs = await db.clubs.find().to_list(1000)
    clubs_response = []
    
    for club in clubs:
        club_dict = {k: v for k, v in club.items() if k != "_id"}
        if current_user:
            club_dict["is_member"] = current_user.id in club.get("members", [])
        clubs_response.append(ClubResponse(**club_dict))
    
    return clubs_response

@api_router.get("/clubs/{club_id}", response_model=ClubResponse)
async def get_club(club_id: str, current_user: Optional[User] = Depends(get_current_user)):
    club = await db.clubs.find_one({"id": club_id})
    if not club:
        raise HTTPException(status_code=404, detail="Club not found")
    
    club_dict = {k: v for k, v in club.items() if k != "_id"}
    if current_user:
        club_dict["is_member"] = current_user.id in club.get("members", [])
    
    return ClubResponse(**club_dict)

@api_router.post("/clubs", response_model=ClubResponse)
async def create_club(club_data: ClubCreate, current_user: User = Depends(require_role(["admin", "dsw"]))):
    club = Club(**club_data.dict(), created_by=current_user.id)
    await db.clubs.insert_one(club.dict())
    return ClubResponse(**club.dict())

@api_router.put("/clubs/{club_id}", response_model=ClubResponse)
async def update_club(club_id: str, club_data: ClubCreate, current_user: User = Depends(require_role(["admin", "dsw"]))):
    club = await db.clubs.find_one({"id": club_id})
    if not club:
        raise HTTPException(status_code=404, detail="Club not found")
    
    updated_data = club_data.dict()
    await db.clubs.update_one({"id": club_id}, {"$set": updated_data})
    
    updated_club = await db.clubs.find_one({"id": club_id})
    return ClubResponse(**{k: v for k, v in updated_club.items() if k != "_id"})

@api_router.delete("/clubs/{club_id}")
async def delete_club(club_id: str, current_user: User = Depends(require_role(["admin", "dsw"]))):
    result = await db.clubs.delete_one({"id": club_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Club not found")
    return {"message": "Club deleted successfully"}

@api_router.post("/clubs/{club_id}/join")
async def join_club(club_id: str, current_user: User = Depends(get_current_user)):
    club = await db.clubs.find_one({"id": club_id})
    if not club:
        raise HTTPException(status_code=404, detail="Club not found")
    
    if current_user.id in club.get("members", []):
        raise HTTPException(status_code=400, detail="Already a member of this club")
    
    # Add user to club members
    await db.clubs.update_one(
        {"id": club_id},
        {"$addToSet": {"members": current_user.id}}
    )
    
    # Add club to user's clubs
    await db.users.update_one(
        {"id": current_user.id},
        {"$addToSet": {"clubs": club_id}}
    )
    
    return {"message": "Successfully joined club"}

@api_router.post("/clubs/{club_id}/leave")
async def leave_club(club_id: str, current_user: User = Depends(get_current_user)):
    club = await db.clubs.find_one({"id": club_id})
    if not club:
        raise HTTPException(status_code=404, detail="Club not found")
    
    # Remove user from club members
    await db.clubs.update_one(
        {"id": club_id},
        {"$pull": {"members": current_user.id}}
    )
    
    # Remove club from user's clubs
    await db.users.update_one(
        {"id": current_user.id},
        {"$pull": {"clubs": club_id}}
    )
    
    return {"message": "Successfully left club"}

# Admin endpoints
@api_router.get("/admin/students")
async def get_students(current_user: User = Depends(require_role(["admin", "dsw"]))):
    students = await db.users.find({"role": "student"}).to_list(1000)
    return {"students": [UserResponse(**{k: v for k, v in student.items() if k not in ["password", "_id"]}) for student in students]}

@api_router.put("/admin/students/{student_id}/block")
async def block_student(student_id: str, current_user: User = Depends(require_role(["admin", "dsw"]))):
    result = await db.users.update_one(
        {"id": student_id, "role": "student"},
        {"$set": {"is_blocked": True}}
    )
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Student not found")
    return {"message": "Student blocked successfully"}

@api_router.put("/admin/students/{student_id}/unblock")
async def unblock_student(student_id: str, current_user: User = Depends(require_role(["admin", "dsw"]))):
    result = await db.users.update_one(
        {"id": student_id, "role": "student"},
        {"$set": {"is_blocked": False}}
    )
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Student not found")
    return {"message": "Student unblocked successfully"}

@api_router.delete("/admin/students/{student_id}")
async def delete_student(student_id: str, current_user: User = Depends(require_role(["admin", "dsw"]))):
    result = await db.users.delete_one({"id": student_id, "role": "student"})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Student not found")
    return {"message": "Student deleted successfully"}

@api_router.get("/admin/admins")
async def get_admins(current_user: User = Depends(require_role(["dsw"]))):
    admins = await db.users.find({"role": {"$in": ["admin", "dsw"]}}).to_list(1000)
    return [UserResponse(**{k: v for k, v in admin.items() if k not in ["password", "_id"]}) for admin in admins]

# Include router
app.include_router(api_router)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()