from fastapi import FastAPI, APIRouter, HTTPException, Depends, Query
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, EmailStr
from typing import List, Optional
import uuid
from datetime import datetime, timezone, timedelta
import jwt
import bcrypt

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ.get('DB_NAME', 'vitalize_db')]

JWT_SECRET = os.environ.get('JWT_SECRET', 'vitalize-jwt-secret-key-2026')
JWT_ALGORITHM = 'HS256'
JWT_EXPIRATION_HOURS = 72

app = FastAPI(title="Vitalize API")
api_router = APIRouter(prefix="/api")
security = HTTPBearer()

# ===== PYDANTIC MODELS =====
class UserSignup(BaseModel):
    email: EmailStr
    password: str
    name: str
    role: str = "participant"

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class UserUpdate(BaseModel):
    name: Optional[str] = None
    bio: Optional[str] = None
    interests: Optional[List[str]] = None
    experience_level: Optional[str] = None
    profile_photo: Optional[str] = None
    role: Optional[str] = None

class SessionCreate(BaseModel):
    title: str
    description: str
    category: str
    sub_category: Optional[str] = None
    date: str
    time: str
    duration: int
    recurrence: str = "one-time"
    venue_type: str = "in-person"
    venue_address: Optional[str] = None
    online_link: Optional[str] = None
    max_participants: int = 20
    price: float = 0
    skill_level: str = "all"
    image: Optional[str] = None
    equipment: Optional[List[str]] = None
    cancellation_policy: str = "flexible"

class PostCreate(BaseModel):
    content: str
    image: Optional[str] = None

class CommentCreate(BaseModel):
    content: str

class MessageCreate(BaseModel):
    content: str

class ReviewCreate(BaseModel):
    rating: int
    comment: Optional[str] = None

class ConversationCreate(BaseModel):
    participant_id: str

# ===== AUTH HELPERS =====
def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode(), bcrypt.gensalt()).decode()

def verify_password(password: str, hashed: str) -> bool:
    return bcrypt.checkpw(password.encode(), hashed.encode())

def create_token(user_id: str) -> str:
    payload = {
        "user_id": user_id,
        "exp": datetime.now(timezone.utc) + timedelta(hours=JWT_EXPIRATION_HOURS),
        "iat": datetime.now(timezone.utc)
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    try:
        payload = jwt.decode(credentials.credentials, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        user_id = payload["user_id"]
        user = await db.users.find_one({"id": user_id}, {"_id": 0, "password_hash": 0})
        if not user:
            raise HTTPException(status_code=401, detail="User not found")
        return user
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")

# ===== AUTH ROUTES =====
@api_router.post("/auth/signup")
async def signup(data: UserSignup):
    existing = await db.users.find_one({"email": data.email})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    user_id = str(uuid.uuid4())
    user = {
        "id": user_id, "email": data.email,
        "password_hash": hash_password(data.password),
        "name": data.name, "role": data.role, "bio": "",
        "interests": [], "experience_level": "beginner",
        "profile_photo": None, "is_verified": False,
        "followers_count": 0, "following_count": 0,
        "sessions_hosted": 0, "sessions_attended": 0,
        "rating": 0, "reviews_count": 0,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.users.insert_one(user)
    token = create_token(user_id)
    user_resp = {k: v for k, v in user.items() if k not in ["_id", "password_hash"]}
    return {"token": token, "user": user_resp}

@api_router.post("/auth/login")
async def login(data: UserLogin):
    user = await db.users.find_one({"email": data.email})
    if not user or not verify_password(data.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    token = create_token(user["id"])
    user_resp = {k: v for k, v in user.items() if k not in ["_id", "password_hash"]}
    return {"token": token, "user": user_resp}

@api_router.get("/auth/me")
async def get_me(user=Depends(get_current_user)):
    return user

@api_router.put("/auth/profile")
async def update_profile(data: UserUpdate, user=Depends(get_current_user)):
    update_data = {k: v for k, v in data.dict().items() if v is not None}
    if update_data:
        await db.users.update_one({"id": user["id"]}, {"$set": update_data})
    updated = await db.users.find_one({"id": user["id"]}, {"_id": 0, "password_hash": 0})
    return updated

# ===== CATEGORIES =====
CATEGORIES = [
    {"id": "yoga", "name": "Yoga", "icon": "leaf", "color": "#10B981"},
    {"id": "meditation", "name": "Meditation", "icon": "flower", "color": "#8B5CF6"},
    {"id": "sports", "name": "Sports", "icon": "football", "color": "#F59E0B"},
    {"id": "gym", "name": "Gym & Fitness", "icon": "barbell", "color": "#EF4444"},
    {"id": "running", "name": "Running", "icon": "walk", "color": "#3B82F6"},
    {"id": "martial_arts", "name": "Martial Arts", "icon": "hand-left", "color": "#EC4899"},
    {"id": "dance", "name": "Dance", "icon": "musical-notes", "color": "#F97316"},
    {"id": "swimming", "name": "Swimming", "icon": "water", "color": "#06B6D4"},
]

@api_router.get("/categories")
async def get_categories():
    return CATEGORIES

# ===== SESSION ROUTES =====
@api_router.get("/sessions")
async def list_sessions(
    category: Optional[str] = None,
    venue_type: Optional[str] = None,
    skill_level: Optional[str] = None,
    price_max: Optional[float] = None,
    search: Optional[str] = None,
    limit: int = Query(default=20, le=50),
    skip: int = 0
):
    query = {}
    if category:
        query["category"] = category
    if venue_type:
        query["venue_type"] = venue_type
    if skill_level and skill_level != "all":
        query["skill_level"] = {"$in": [skill_level, "all"]}
    if price_max is not None:
        query["price"] = {"$lte": price_max}
    if search:
        query["$or"] = [
            {"title": {"$regex": search, "$options": "i"}},
            {"description": {"$regex": search, "$options": "i"}}
        ]
    sessions = await db.sessions.find(query, {"_id": 0}).sort("created_at", -1).skip(skip).limit(limit).to_list(limit)
    for session in sessions:
        coach = await db.users.find_one({"id": session["coach_id"]}, {"_id": 0, "password_hash": 0})
        session["coach"] = coach
        count = await db.bookings.count_documents({"session_id": session["id"], "status": "confirmed"})
        session["bookings_count"] = count
    return sessions

@api_router.post("/sessions")
async def create_session(data: SessionCreate, user=Depends(get_current_user)):
    if user["role"] != "coach":
        raise HTTPException(status_code=403, detail="Only coaches can create sessions")
    session_id = str(uuid.uuid4())
    session = {
        "id": session_id, "coach_id": user["id"],
        **data.dict(),
        "bookings_count": 0, "interested_count": 0,
        "rating": 0, "reviews_count": 0, "status": "active",
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.sessions.insert_one(session)
    await db.users.update_one({"id": user["id"]}, {"$inc": {"sessions_hosted": 1}})
    return {k: v for k, v in session.items() if k != "_id"}

@api_router.get("/sessions/{session_id}")
async def get_session(session_id: str, user=Depends(get_current_user)):
    session = await db.sessions.find_one({"id": session_id}, {"_id": 0})
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    coach = await db.users.find_one({"id": session["coach_id"]}, {"_id": 0, "password_hash": 0})
    session["coach"] = coach
    count = await db.bookings.count_documents({"session_id": session_id, "status": "confirmed"})
    session["bookings_count"] = count
    user_booking = await db.bookings.find_one({"session_id": session_id, "user_id": user["id"]}, {"_id": 0})
    session["user_booked"] = user_booking is not None
    user_interest = await db.interests.find_one({"session_id": session_id, "user_id": user["id"]})
    session["user_interested"] = user_interest is not None
    reviews = await db.reviews.find({"session_id": session_id}, {"_id": 0}).sort("created_at", -1).to_list(50)
    for review in reviews:
        reviewer = await db.users.find_one({"id": review["user_id"]}, {"_id": 0, "password_hash": 0})
        review["user"] = reviewer
    session["reviews"] = reviews
    return session

# ===== BOOKING ROUTES =====
@api_router.post("/sessions/{session_id}/book")
async def book_session(session_id: str, user=Depends(get_current_user)):
    session = await db.sessions.find_one({"id": session_id}, {"_id": 0})
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    existing = await db.bookings.find_one({"session_id": session_id, "user_id": user["id"]})
    if existing:
        raise HTTPException(status_code=400, detail="Already booked")
    count = await db.bookings.count_documents({"session_id": session_id, "status": "confirmed"})
    if count >= session["max_participants"]:
        raise HTTPException(status_code=400, detail="Session is full")
    booking = {
        "id": str(uuid.uuid4()), "session_id": session_id,
        "user_id": user["id"], "status": "confirmed",
        "payment_status": "completed" if session["price"] > 0 else "free",
        "amount": session["price"],
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.bookings.insert_one(booking)
    await db.users.update_one({"id": user["id"]}, {"$inc": {"sessions_attended": 1}})
    await db.notifications.insert_one({
        "id": str(uuid.uuid4()), "user_id": session["coach_id"],
        "type": "booking", "title": "New Booking",
        "message": f"{user['name']} booked your session '{session['title']}'",
        "data": {"session_id": session_id}, "read": False,
        "created_at": datetime.now(timezone.utc).isoformat()
    })
    return {k: v for k, v in booking.items() if k != "_id"}

@api_router.post("/sessions/{session_id}/interest")
async def express_interest(session_id: str, user=Depends(get_current_user)):
    existing = await db.interests.find_one({"session_id": session_id, "user_id": user["id"]})
    if existing:
        await db.interests.delete_one({"session_id": session_id, "user_id": user["id"]})
        await db.sessions.update_one({"id": session_id}, {"$inc": {"interested_count": -1}})
        return {"interested": False}
    await db.interests.insert_one({
        "id": str(uuid.uuid4()), "session_id": session_id,
        "user_id": user["id"], "created_at": datetime.now(timezone.utc).isoformat()
    })
    await db.sessions.update_one({"id": session_id}, {"$inc": {"interested_count": 1}})
    return {"interested": True}

@api_router.get("/bookings")
async def get_my_bookings(user=Depends(get_current_user)):
    bookings = await db.bookings.find({"user_id": user["id"]}, {"_id": 0}).sort("created_at", -1).to_list(100)
    for booking in bookings:
        session = await db.sessions.find_one({"id": booking["session_id"]}, {"_id": 0})
        if session:
            coach = await db.users.find_one({"id": session["coach_id"]}, {"_id": 0, "password_hash": 0})
            session["coach"] = coach
        booking["session"] = session
    return bookings

# ===== REVIEW ROUTES =====
@api_router.post("/sessions/{session_id}/review")
async def create_review(session_id: str, data: ReviewCreate, user=Depends(get_current_user)):
    session = await db.sessions.find_one({"id": session_id})
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    existing = await db.reviews.find_one({"session_id": session_id, "user_id": user["id"]})
    if existing:
        raise HTTPException(status_code=400, detail="Already reviewed")
    review = {
        "id": str(uuid.uuid4()), "session_id": session_id,
        "user_id": user["id"], "coach_id": session["coach_id"],
        "rating": data.rating, "comment": data.comment,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.reviews.insert_one(review)
    all_reviews = await db.reviews.find({"session_id": session_id}).to_list(1000)
    avg = sum(r["rating"] for r in all_reviews) / len(all_reviews)
    await db.sessions.update_one({"id": session_id}, {"$set": {"rating": round(avg, 1), "reviews_count": len(all_reviews)}})
    coach_reviews = await db.reviews.find({"coach_id": session["coach_id"]}).to_list(1000)
    cavg = sum(r["rating"] for r in coach_reviews) / len(coach_reviews)
    await db.users.update_one({"id": session["coach_id"]}, {"$set": {"rating": round(cavg, 1), "reviews_count": len(coach_reviews)}})
    return {k: v for k, v in review.items() if k != "_id"}

# ===== COMMUNITY POSTS =====
@api_router.get("/posts")
async def get_posts(limit: int = 20, skip: int = 0):
    posts = await db.posts.find({}, {"_id": 0}).sort("created_at", -1).skip(skip).limit(limit).to_list(limit)
    for post in posts:
        author = await db.users.find_one({"id": post["user_id"]}, {"_id": 0, "password_hash": 0})
        post["author"] = author
    return posts

@api_router.post("/posts")
async def create_post(data: PostCreate, user=Depends(get_current_user)):
    post = {
        "id": str(uuid.uuid4()), "user_id": user["id"],
        "content": data.content, "image": data.image,
        "likes": [], "likes_count": 0, "comments_count": 0,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.posts.insert_one(post)
    return {k: v for k, v in post.items() if k != "_id"}

@api_router.post("/posts/{post_id}/like")
async def toggle_like(post_id: str, user=Depends(get_current_user)):
    post = await db.posts.find_one({"id": post_id})
    if not post:
        raise HTTPException(status_code=404, detail="Post not found")
    if user["id"] in post.get("likes", []):
        await db.posts.update_one({"id": post_id}, {"$pull": {"likes": user["id"]}, "$inc": {"likes_count": -1}})
        return {"liked": False}
    else:
        await db.posts.update_one({"id": post_id}, {"$push": {"likes": user["id"]}, "$inc": {"likes_count": 1}})
        return {"liked": True}

@api_router.get("/posts/{post_id}/comments")
async def get_comments(post_id: str):
    comments = await db.comments.find({"post_id": post_id}, {"_id": 0}).sort("created_at", 1).to_list(100)
    for comment in comments:
        author = await db.users.find_one({"id": comment["user_id"]}, {"_id": 0, "password_hash": 0})
        comment["author"] = author
    return comments

@api_router.post("/posts/{post_id}/comment")
async def add_comment(post_id: str, data: CommentCreate, user=Depends(get_current_user)):
    comment = {
        "id": str(uuid.uuid4()), "post_id": post_id,
        "user_id": user["id"], "content": data.content,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.comments.insert_one(comment)
    await db.posts.update_one({"id": post_id}, {"$inc": {"comments_count": 1}})
    return {k: v for k, v in comment.items() if k != "_id"}

# ===== FOLLOW =====
@api_router.post("/users/{user_id}/follow")
async def toggle_follow(user_id: str, user=Depends(get_current_user)):
    if user_id == user["id"]:
        raise HTTPException(status_code=400, detail="Cannot follow yourself")
    existing = await db.follows.find_one({"follower_id": user["id"], "following_id": user_id})
    if existing:
        await db.follows.delete_one({"follower_id": user["id"], "following_id": user_id})
        await db.users.update_one({"id": user["id"]}, {"$inc": {"following_count": -1}})
        await db.users.update_one({"id": user_id}, {"$inc": {"followers_count": -1}})
        return {"following": False}
    await db.follows.insert_one({
        "id": str(uuid.uuid4()), "follower_id": user["id"],
        "following_id": user_id, "created_at": datetime.now(timezone.utc).isoformat()
    })
    await db.users.update_one({"id": user["id"]}, {"$inc": {"following_count": 1}})
    await db.users.update_one({"id": user_id}, {"$inc": {"followers_count": 1}})
    await db.notifications.insert_one({
        "id": str(uuid.uuid4()), "user_id": user_id,
        "type": "follow", "title": "New Follower",
        "message": f"{user['name']} started following you",
        "data": {"user_id": user["id"]}, "read": False,
        "created_at": datetime.now(timezone.utc).isoformat()
    })
    return {"following": True}

@api_router.get("/users/{user_id}")
async def get_user_profile(user_id: str, user=Depends(get_current_user)):
    profile = await db.users.find_one({"id": user_id}, {"_id": 0, "password_hash": 0})
    if not profile:
        raise HTTPException(status_code=404, detail="User not found")
    is_following = await db.follows.find_one({"follower_id": user["id"], "following_id": user_id})
    profile["is_following"] = is_following is not None
    if profile["role"] == "coach":
        sessions = await db.sessions.find({"coach_id": user_id}, {"_id": 0}).sort("created_at", -1).to_list(50)
        profile["sessions"] = sessions
    return profile

# ===== MESSAGING =====
@api_router.get("/conversations")
async def get_conversations(user=Depends(get_current_user)):
    conversations = await db.conversations.find({"participants": user["id"]}, {"_id": 0}).sort("updated_at", -1).to_list(50)
    for conv in conversations:
        other_id = next((p for p in conv["participants"] if p != user["id"]), None)
        if other_id:
            other_user = await db.users.find_one({"id": other_id}, {"_id": 0, "password_hash": 0})
            conv["other_user"] = other_user
        unread = await db.messages.count_documents({"conversation_id": conv["id"], "sender_id": {"$ne": user["id"]}, "read": False})
        conv["unread_count"] = unread
    return conversations

@api_router.post("/conversations")
async def create_conversation(data: ConversationCreate, user=Depends(get_current_user)):
    existing = await db.conversations.find_one({"participants": {"$all": [user["id"], data.participant_id]}})
    if existing:
        return {k: v for k, v in existing.items() if k != "_id"}
    conv = {
        "id": str(uuid.uuid4()), "participants": [user["id"], data.participant_id],
        "last_message": None, "updated_at": datetime.now(timezone.utc).isoformat(),
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.conversations.insert_one(conv)
    return {k: v for k, v in conv.items() if k != "_id"}

@api_router.get("/conversations/{conversation_id}/messages")
async def get_messages(conversation_id: str, user=Depends(get_current_user)):
    messages = await db.messages.find({"conversation_id": conversation_id}, {"_id": 0}).sort("created_at", 1).to_list(200)
    await db.messages.update_many(
        {"conversation_id": conversation_id, "sender_id": {"$ne": user["id"]}, "read": False},
        {"$set": {"read": True}}
    )
    return messages

@api_router.post("/conversations/{conversation_id}/messages")
async def send_message(conversation_id: str, data: MessageCreate, user=Depends(get_current_user)):
    message = {
        "id": str(uuid.uuid4()), "conversation_id": conversation_id,
        "sender_id": user["id"], "content": data.content,
        "read": False, "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.messages.insert_one(message)
    await db.conversations.update_one(
        {"id": conversation_id},
        {"$set": {"last_message": data.content, "updated_at": datetime.now(timezone.utc).isoformat()}}
    )
    conv = await db.conversations.find_one({"id": conversation_id})
    if conv:
        other_id = next((p for p in conv["participants"] if p != user["id"]), None)
        if other_id:
            await db.notifications.insert_one({
                "id": str(uuid.uuid4()), "user_id": other_id,
                "type": "message", "title": "New Message",
                "message": f"{user['name']}: {data.content[:50]}",
                "data": {"conversation_id": conversation_id}, "read": False,
                "created_at": datetime.now(timezone.utc).isoformat()
            })
    return {k: v for k, v in message.items() if k != "_id"}

# ===== NOTIFICATIONS =====
@api_router.get("/notifications")
async def get_notifications(user=Depends(get_current_user)):
    return await db.notifications.find({"user_id": user["id"]}, {"_id": 0}).sort("created_at", -1).to_list(50)

@api_router.put("/notifications/read-all")
async def mark_all_read(user=Depends(get_current_user)):
    await db.notifications.update_many({"user_id": user["id"], "read": False}, {"$set": {"read": True}})
    return {"success": True}

# ===== COACH DASHBOARD =====
@api_router.get("/coach/dashboard")
async def coach_dashboard(user=Depends(get_current_user)):
    if user["role"] != "coach":
        raise HTTPException(status_code=403, detail="Not a coach")
    sessions = await db.sessions.find({"coach_id": user["id"]}, {"_id": 0}).sort("date", -1).to_list(100)
    total_earnings = 0
    total_participants = 0
    for s in sessions:
        bks = await db.bookings.find({"session_id": s["id"], "status": "confirmed"}, {"_id": 0}).to_list(100)
        s["attendees"] = len(bks)
        s["earnings"] = sum(b.get("amount", 0) for b in bks)
        total_earnings += s["earnings"]
        total_participants += len(bks)
    reviews = await db.reviews.find({"coach_id": user["id"]}, {"_id": 0}).sort("created_at", -1).to_list(50)
    for r in reviews:
        reviewer = await db.users.find_one({"id": r["user_id"]}, {"_id": 0, "password_hash": 0})
        r["user"] = reviewer
    return {
        "sessions": sessions, "total_sessions": len(sessions),
        "total_earnings": total_earnings, "total_participants": total_participants,
        "rating": user.get("rating", 0), "reviews_count": user.get("reviews_count", 0),
        "reviews": reviews
    }

@api_router.get("/coach/sessions")
async def get_coach_sessions(user=Depends(get_current_user)):
    if user["role"] != "coach":
        raise HTTPException(status_code=403, detail="Not a coach")
    sessions = await db.sessions.find({"coach_id": user["id"]}, {"_id": 0}).sort("created_at", -1).to_list(100)
    for s in sessions:
        count = await db.bookings.count_documents({"session_id": s["id"], "status": "confirmed"})
        s["bookings_count"] = count
    return sessions

app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

# ===== SEED DATA =====
@app.on_event("startup")
async def seed_data():
    user_count = await db.users.count_documents({})
    if user_count > 0:
        return
    logger.info("Seeding database...")
    coaches = [
        {
            "id": "coach-1", "email": "sarah@vitalize.com",
            "password_hash": hash_password("password123"),
            "name": "Sarah Chen", "role": "coach",
            "bio": "Certified yoga instructor with 10+ years of experience. Specializing in Vinyasa and Yin yoga.",
            "interests": ["yoga", "meditation"], "experience_level": "advanced",
            "profile_photo": None, "is_verified": True,
            "followers_count": 128, "following_count": 45,
            "sessions_hosted": 156, "sessions_attended": 0,
            "rating": 4.8, "reviews_count": 89,
            "created_at": datetime.now(timezone.utc).isoformat()
        },
        {
            "id": "coach-2", "email": "mike@vitalize.com",
            "password_hash": hash_password("password123"),
            "name": "Mike Johnson", "role": "coach",
            "bio": "Former professional athlete turned fitness coach. CrossFit Level 2 certified.",
            "interests": ["gym", "sports", "running"], "experience_level": "advanced",
            "profile_photo": None, "is_verified": True,
            "followers_count": 256, "following_count": 32,
            "sessions_hosted": 89, "sessions_attended": 0,
            "rating": 4.6, "reviews_count": 54,
            "created_at": datetime.now(timezone.utc).isoformat()
        },
        {
            "id": "coach-3", "email": "priya@vitalize.com",
            "password_hash": hash_password("password123"),
            "name": "Priya Sharma", "role": "coach",
            "bio": "Meditation and mindfulness guide. Helping people find inner peace for 8 years.",
            "interests": ["meditation", "yoga"], "experience_level": "advanced",
            "profile_photo": None, "is_verified": True,
            "followers_count": 192, "following_count": 67,
            "sessions_hosted": 210, "sessions_attended": 0,
            "rating": 4.9, "reviews_count": 134,
            "created_at": datetime.now(timezone.utc).isoformat()
        }
    ]
    participants = [
        {
            "id": "user-1", "email": "alex@test.com",
            "password_hash": hash_password("password123"),
            "name": "Alex Rivera", "role": "participant",
            "bio": "Fitness enthusiast looking to try new things!",
            "interests": ["yoga", "running", "gym"], "experience_level": "intermediate",
            "profile_photo": None, "is_verified": False,
            "followers_count": 23, "following_count": 15,
            "sessions_hosted": 0, "sessions_attended": 12,
            "rating": 0, "reviews_count": 0,
            "created_at": datetime.now(timezone.utc).isoformat()
        },
        {
            "id": "user-2", "email": "emma@test.com",
            "password_hash": hash_password("password123"),
            "name": "Emma Watson", "role": "participant",
            "bio": "Yoga lover and meditation practitioner",
            "interests": ["yoga", "meditation"], "experience_level": "beginner",
            "profile_photo": None, "is_verified": False,
            "followers_count": 45, "following_count": 28,
            "sessions_hosted": 0, "sessions_attended": 8,
            "rating": 0, "reviews_count": 0,
            "created_at": datetime.now(timezone.utc).isoformat()
        }
    ]
    await db.users.insert_many(coaches + participants)
    sessions = [
        {
            "id": "session-1", "coach_id": "coach-1",
            "title": "Morning Vinyasa Flow",
            "description": "Start your day with an energizing Vinyasa yoga flow. Suitable for all levels.",
            "category": "yoga", "sub_category": "Vinyasa",
            "date": "2026-03-15", "time": "07:00", "duration": 60,
            "recurrence": "weekly", "venue_type": "in-person",
            "venue_address": "Central Park Yoga Lawn, New York",
            "online_link": None, "max_participants": 25, "price": 15.0,
            "skill_level": "all",
            "image": "https://images.unsplash.com/photo-1763403921315-f2ef8697199f?w=800",
            "equipment": ["Yoga mat", "Water bottle"],
            "cancellation_policy": "flexible",
            "bookings_count": 0, "interested_count": 12,
            "rating": 4.8, "reviews_count": 15, "status": "active",
            "created_at": datetime.now(timezone.utc).isoformat()
        },
        {
            "id": "session-2", "coach_id": "coach-2",
            "title": "HIIT Bootcamp",
            "description": "High-intensity interval training that will push your limits. Burn fat and build muscle.",
            "category": "gym", "sub_category": "HIIT",
            "date": "2026-03-16", "time": "18:00", "duration": 45,
            "recurrence": "weekly", "venue_type": "in-person",
            "venue_address": "FitZone Gym, Brooklyn",
            "online_link": None, "max_participants": 15, "price": 20.0,
            "skill_level": "intermediate",
            "image": "https://images.unsplash.com/photo-1758875569118-ca98d110a1fa?w=800",
            "equipment": ["Running shoes", "Towel"],
            "cancellation_policy": "moderate",
            "bookings_count": 0, "interested_count": 8,
            "rating": 4.6, "reviews_count": 22, "status": "active",
            "created_at": datetime.now(timezone.utc).isoformat()
        },
        {
            "id": "session-3", "coach_id": "coach-3",
            "title": "Guided Meditation & Breathwork",
            "description": "Find your inner calm with this guided meditation session. Perfect for all levels.",
            "category": "meditation", "sub_category": "Guided",
            "date": "2026-03-17", "time": "08:00", "duration": 30,
            "recurrence": "one-time", "venue_type": "online",
            "venue_address": None, "online_link": "https://zoom.us/j/example",
            "max_participants": 50, "price": 0,
            "skill_level": "beginner", "image": None,
            "equipment": ["Comfortable cushion"],
            "cancellation_policy": "flexible",
            "bookings_count": 0, "interested_count": 24,
            "rating": 4.9, "reviews_count": 45, "status": "active",
            "created_at": datetime.now(timezone.utc).isoformat()
        },
        {
            "id": "session-4", "coach_id": "coach-2",
            "title": "5K Running Club",
            "description": "Join our weekly 5K running group! All paces welcome.",
            "category": "running", "sub_category": "5K Training",
            "date": "2026-03-18", "time": "06:30", "duration": 45,
            "recurrence": "weekly", "venue_type": "in-person",
            "venue_address": "Prospect Park, Brooklyn",
            "online_link": None, "max_participants": 30, "price": 0,
            "skill_level": "all",
            "image": "https://images.unsplash.com/photo-1762169786069-be5b81cd42b9?w=800",
            "equipment": ["Running shoes"],
            "cancellation_policy": "flexible",
            "bookings_count": 0, "interested_count": 18,
            "rating": 4.7, "reviews_count": 12, "status": "active",
            "created_at": datetime.now(timezone.utc).isoformat()
        },
        {
            "id": "session-5", "coach_id": "coach-1",
            "title": "Yin Yoga & Deep Stretch",
            "description": "A slow-paced yoga class targeting deep connective tissues for flexibility.",
            "category": "yoga", "sub_category": "Yin",
            "date": "2026-03-19", "time": "19:00", "duration": 75,
            "recurrence": "weekly", "venue_type": "in-person",
            "venue_address": "Harmony Studio, Manhattan",
            "online_link": None, "max_participants": 20, "price": 18.0,
            "skill_level": "all",
            "image": "https://images.unsplash.com/photo-1761034114082-c2d63456a82a?w=800",
            "equipment": ["Yoga mat", "Blocks"],
            "cancellation_policy": "flexible",
            "bookings_count": 0, "interested_count": 15,
            "rating": 4.9, "reviews_count": 28, "status": "active",
            "created_at": datetime.now(timezone.utc).isoformat()
        },
        {
            "id": "session-6", "coach_id": "coach-3",
            "title": "Morning Breathwork Circle",
            "description": "Transform your mornings with powerful breathing techniques.",
            "category": "meditation", "sub_category": "Breathwork",
            "date": "2026-03-20", "time": "06:00", "duration": 40,
            "recurrence": "weekly", "venue_type": "online",
            "venue_address": None, "online_link": "https://zoom.us/j/breathwork",
            "max_participants": 40, "price": 10.0,
            "skill_level": "all", "image": None,
            "equipment": [],
            "cancellation_policy": "flexible",
            "bookings_count": 0, "interested_count": 20,
            "rating": 4.8, "reviews_count": 18, "status": "active",
            "created_at": datetime.now(timezone.utc).isoformat()
        }
    ]
    await db.sessions.insert_many(sessions)
    posts = [
        {
            "id": "post-1", "user_id": "coach-1",
            "content": "Beautiful morning practice today! The pose begins when you want to leave it. Stay present, breathe deep.",
            "image": None, "likes": ["user-1", "user-2"], "likes_count": 2, "comments_count": 1,
            "created_at": datetime.now(timezone.utc).isoformat()
        },
        {
            "id": "post-2", "user_id": "coach-2",
            "content": "Just finished an amazing HIIT session with 15 warriors! Everyone pushed their limits today. Progress, not perfection!",
            "image": None, "likes": ["user-1"], "likes_count": 1, "comments_count": 0,
            "created_at": datetime.now(timezone.utc).isoformat()
        },
        {
            "id": "post-3", "user_id": "coach-3",
            "content": "5 minutes of mindful breathing can change your entire day. Try this: inhale 4, hold 4, exhale 6. Repeat 5 times.",
            "image": None, "likes": ["user-1", "user-2", "coach-1"], "likes_count": 3, "comments_count": 2,
            "created_at": datetime.now(timezone.utc).isoformat()
        }
    ]
    await db.posts.insert_many(posts)
    comments = [
        {"id": "comment-1", "post_id": "post-1", "user_id": "user-1", "content": "Can't wait for tomorrow's class!", "created_at": datetime.now(timezone.utc).isoformat()},
        {"id": "comment-2", "post_id": "post-3", "user_id": "user-2", "content": "This technique is a game changer!", "created_at": datetime.now(timezone.utc).isoformat()},
        {"id": "comment-3", "post_id": "post-3", "user_id": "user-1", "content": "Tried it this morning, felt so much calmer!", "created_at": datetime.now(timezone.utc).isoformat()},
    ]
    await db.comments.insert_many(comments)
    bookings = [
        {"id": "booking-1", "session_id": "session-1", "user_id": "user-1", "status": "confirmed", "payment_status": "completed", "amount": 15.0, "created_at": datetime.now(timezone.utc).isoformat()},
        {"id": "booking-2", "session_id": "session-3", "user_id": "user-2", "status": "confirmed", "payment_status": "free", "amount": 0, "created_at": datetime.now(timezone.utc).isoformat()},
    ]
    await db.bookings.insert_many(bookings)
    conversations = [{"id": "conv-1", "participants": ["user-1", "coach-1"], "last_message": "See you at the session tomorrow!", "updated_at": datetime.now(timezone.utc).isoformat(), "created_at": datetime.now(timezone.utc).isoformat()}]
    await db.conversations.insert_many(conversations)
    messages_data = [
        {"id": "msg-1", "conversation_id": "conv-1", "sender_id": "user-1", "content": "Hi Sarah! I just booked your Vinyasa class. Do I need to bring anything special?", "read": True, "created_at": datetime.now(timezone.utc).isoformat()},
        {"id": "msg-2", "conversation_id": "conv-1", "sender_id": "coach-1", "content": "Welcome Alex! Just bring your yoga mat and water. See you tomorrow!", "read": True, "created_at": datetime.now(timezone.utc).isoformat()},
    ]
    await db.messages.insert_many(messages_data)
    await db.notifications.insert_one({"id": "notif-1", "user_id": "user-1", "type": "booking", "title": "Booking Confirmed", "message": "You're booked for Morning Vinyasa Flow with Sarah Chen", "data": {"session_id": "session-1"}, "read": False, "created_at": datetime.now(timezone.utc).isoformat()})
    await db.reviews.insert_one({"id": "review-1", "session_id": "session-1", "user_id": "user-2", "coach_id": "coach-1", "rating": 5, "comment": "Amazing class! Sarah is such a great instructor!", "created_at": datetime.now(timezone.utc).isoformat()})
    await db.users.create_index("email", unique=True)
    await db.users.create_index("id", unique=True)
    await db.sessions.create_index("id", unique=True)
    await db.sessions.create_index("coach_id")
    await db.sessions.create_index("category")
    await db.bookings.create_index([("session_id", 1), ("user_id", 1)])
    await db.follows.create_index([("follower_id", 1), ("following_id", 1)])
    await db.conversations.create_index("participants")
    await db.messages.create_index("conversation_id")
    await db.notifications.create_index("user_id")
    logger.info("Database seeded successfully!")

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
