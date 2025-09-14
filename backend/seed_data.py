import asyncio
import os
from motor.motor_asyncio import AsyncIOMotorClient
from passlib.context import CryptContext
import uuid
from datetime import datetime, timezone

# Load environment
from dotenv import load_dotenv
load_dotenv()

# Password hashing
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

def get_password_hash(password):
    return pwd_context.hash(password)

async def seed_database():
    # Connect to MongoDB
    mongo_url = os.environ['MONGO_URL']
    client = AsyncIOMotorClient(mongo_url)
    db = client[os.environ.get('DB_NAME', 'college_club_management')]
    
    print("🌱 Seeding database with demo data...")
    
    # Clear existing data
    await db.users.delete_many({})
    await db.events.delete_many({})
    await db.clubs.delete_many({})
    print("🗑️  Cleared existing data")
    
    # Create demo users
    demo_users = [
        {
            "id": str(uuid.uuid4()),
            "name": "Admin User",
            "email": "admin@college.edu",
            "password": get_password_hash("admin123"),
            "student_id": "ADM001",
            "department": "Administration",
            "role": "admin",
            "is_blocked": False,
            "clubs": [],
            "events_registered": [],
            "saved_events": [],
            "created_at": datetime.now(timezone.utc)
        },
        {
            "id": str(uuid.uuid4()),
            "name": "DSW Officer",
            "email": "dsw@college.edu",
            "password": get_password_hash("dsw123"),
            "student_id": "DSW001",
            "department": "Student Welfare",
            "role": "dsw",
            "is_blocked": False,
            "clubs": [],
            "events_registered": [],
            "saved_events": [],
            "created_at": datetime.now(timezone.utc)
        },
        {
            "id": str(uuid.uuid4()),
            "name": "John Student",
            "email": "student@college.edu",
            "password": get_password_hash("student123"),
            "student_id": "CS2024001",
            "department": "cs",
            "role": "student",
            "is_blocked": False,
            "clubs": [],
            "events_registered": [],
            "saved_events": [],
            "created_at": datetime.now(timezone.utc)
        },
        {
            "id": str(uuid.uuid4()),
            "name": "Alice Johnson",
            "email": "alice.johnson@college.edu",
            "password": get_password_hash("password123"),
            "student_id": "IT2024002",
            "department": "it",
            "role": "student",
            "is_blocked": False,
            "clubs": [],
            "events_registered": [],
            "saved_events": [],
            "created_at": datetime.now(timezone.utc)
        },
        {
            "id": str(uuid.uuid4()),
            "name": "Bob Smith",
            "email": "bob.smith@college.edu",
            "password": get_password_hash("password123"),
            "student_id": "ECE2024003",
            "department": "ece",
            "role": "student",
            "is_blocked": True,  # Blocked student for demo
            "clubs": [],
            "events_registered": [],
            "saved_events": [],
            "created_at": datetime.now(timezone.utc)
        }
    ]
    
    await db.users.insert_many(demo_users)
    print(f"👤 Created {len(demo_users)} demo users")
    
    # Create demo clubs
    admin_id = demo_users[0]["id"]  # Admin user ID
    demo_clubs = [
        {
            "id": str(uuid.uuid4()),
            "name": "Computer Science Club",
            "description": "A club for computer science enthusiasts to learn, share, and grow together through coding competitions, workshops, and tech talks.",
            "category": "Technology",
            "color": "from-blue-500 to-cyan-500",
            "logo": "https://images.unsplash.com/photo-1517077304055-6e89abbf09b0?w=400",
            "members": [demo_users[2]["id"], demo_users[3]["id"]],  # John and Alice
            "events": [],
            "created_by": admin_id,
            "created_at": datetime.now(timezone.utc)
        },
        {
            "id": str(uuid.uuid4()),
            "name": "Photography Club",
            "description": "Capture moments, tell stories, and explore the art of photography through workshops, photo walks, and exhibitions.",
            "category": "Arts",
            "color": "from-purple-500 to-pink-500",
            "logo": "https://images.unsplash.com/photo-1502920917128-1aa500764cbd?w=400",
            "members": [demo_users[3]["id"]],  # Alice
            "events": [],
            "created_by": admin_id,
            "created_at": datetime.now(timezone.utc)
        },
        {
            "id": str(uuid.uuid4()),
            "name": "Music Society",
            "description": "For music lovers and performers. Join us for concerts, jam sessions, and musical events that bring the campus together.",
            "category": "Arts",
            "color": "from-green-500 to-blue-500",
            "logo": "https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=400",
            "members": [demo_users[2]["id"]],  # John
            "events": [],
            "created_by": admin_id,
            "created_at": datetime.now(timezone.utc)
        },
        {
            "id": str(uuid.uuid4()),
            "name": "Debate Society",
            "description": "Sharpen your argumentation skills, engage in intellectual discussions, and participate in inter-college debate competitions.",
            "category": "Academic",
            "color": "from-red-500 to-orange-500",
            "logo": "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400",
            "members": [],
            "events": [],
            "created_by": admin_id,
            "created_at": datetime.now(timezone.utc)
        }
    ]
    
    await db.clubs.insert_many(demo_clubs)
    print(f"🏛️  Created {len(demo_clubs)} demo clubs")
    
    # Create demo events
    demo_events = [
        {
            "id": str(uuid.uuid4()),
            "title": "Annual Tech Fest 2024",
            "description": "Join us for the biggest technology festival of the year! Featuring coding competitions, tech talks, workshops, and networking opportunities with industry professionals.",
            "date": "2024-11-15",
            "time": "09:00",
            "location": "Main Auditorium",
            "club": "Computer Science Club",
            "image": "https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=800",
            "highlights": ["Coding Competition", "Tech Talks", "Networking"],
            "interested": [demo_users[2]["id"], demo_users[3]["id"]],
            "status": "open",
            "created_by": admin_id,
            "created_at": datetime.now(timezone.utc)
        },
        {
            "id": str(uuid.uuid4()),
            "title": "Photography Workshop: Street Photography",
            "description": "Learn the art of street photography from professional photographers. Discover techniques for capturing candid moments and urban landscapes.",
            "date": "2024-10-28",
            "time": "14:00",
            "location": "Art Studio B",
            "club": "Photography Club",
            "image": "https://images.unsplash.com/photo-1502920917128-1aa500764cbd?w=800",
            "highlights": ["Professional Tips", "Hands-on Practice", "Portfolio Review"],
            "interested": [demo_users[3]["id"]],
            "status": "open",
            "created_by": admin_id,
            "created_at": datetime.now(timezone.utc)
        },
        {
            "id": str(uuid.uuid4()),
            "title": "Open Mic Night",
            "description": "Showcase your musical talents! Whether you sing, play instruments, or perform spoken word, this is your stage to shine.",
            "date": "2024-10-25",
            "time": "19:00",
            "location": "Student Center",
            "club": "Music Society",
            "image": "https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=800",
            "highlights": ["Live Performances", "Open Stage", "Refreshments"],
            "interested": [demo_users[2]["id"]],
            "status": "open",
            "created_by": admin_id,
            "created_at": datetime.now(timezone.utc)
        },
        {
            "id": str(uuid.uuid4()),
            "title": "Inter-College Debate Championship",
            "description": "Compete against the best debaters from colleges across the region. Topics will cover current affairs, technology, and social issues.",
            "date": "2024-11-02",
            "time": "10:00",
            "location": "Conference Hall",
            "club": "Debate Society",
            "image": "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=800",
            "highlights": ["Inter-College Competition", "Cash Prizes", "Certificates"],
            "interested": [],
            "status": "open",
            "created_by": admin_id,
            "created_at": datetime.now(timezone.utc)
        },
        {
            "id": str(uuid.uuid4()),
            "title": "AI & Machine Learning Seminar",
            "description": "Explore the future of artificial intelligence and machine learning with industry experts. Learn about career opportunities and latest trends.",
            "date": "2024-11-08",
            "time": "11:00",
            "location": "Lecture Hall 1",
            "club": "Computer Science Club",
            "image": "https://images.unsplash.com/photo-1677442136019-21780ecad995?w=800",
            "highlights": ["Industry Experts", "Career Guidance", "Q&A Session"],
            "interested": [demo_users[2]["id"]],
            "status": "open",
            "created_by": admin_id,
            "created_at": datetime.now(timezone.utc)
        }
    ]
    
    await db.events.insert_many(demo_events)
    print(f"🎉 Created {len(demo_events)} demo events")
    
    print("✅ Database seeded successfully!")
    print("\n📋 Demo Credentials:")
    print("Admin: admin@college.edu / admin123")
    print("DSW: dsw@college.edu / dsw123")
    print("Student: student@college.edu / student123")
    print("Student (Alice): alice.johnson@college.edu / password123")
    print("Student (Bob - Blocked): bob.smith@college.edu / password123")
    
    client.close()

if __name__ == "__main__":
    asyncio.run(seed_database())