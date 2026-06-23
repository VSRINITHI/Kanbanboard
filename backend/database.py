from sqlalchemy import create_engine
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker

SQLALCHEMY_DATABASE_URL = "sqlite:///./kanban.db"

# connect_args={"check_same_thread": False} is required only for SQLite
engine = create_engine(
    SQLALCHEMY_DATABASE_URL, connect_args={"check_same_thread": False}
)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

Base = declarative_base()

# Dependency to get db session
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def seed_default_users():
    """
    Seeds the 5 default user accounts on first startup if they don't already exist.
    Called from main.py after create_all().
    """
    # Import here to avoid circular imports at module load time
    from . import models, auth

    db = SessionLocal()
    try:
        default_accounts = [
            {"name": "Admin",      "email": "admin@kanban.com",  "password": "Admin@123", "role": "admin"},
            {"name": "User One",   "email": "user1@kanban.com",  "password": "User@123",  "role": "user"},
            {"name": "User Two",   "email": "user2@kanban.com",  "password": "User@123",  "role": "user"},
            {"name": "User Three", "email": "user3@kanban.com",  "password": "User@123",  "role": "user"},
            {"name": "User Four",  "email": "user4@kanban.com",  "password": "User@123",  "role": "user"},
        ]

        for account in default_accounts:
            exists = db.query(models.User).filter(models.User.email == account["email"]).first()
            if not exists:
                db_user = models.User(
                    name=account["name"],
                    email=account["email"],
                    password_hash=auth.hash_password(account["password"]),
                    role=account["role"],
                )
                db.add(db_user)

        db.commit()
        print("[Seed] Default user accounts verified/created successfully.")
    except Exception as e:
        db.rollback()
        print(f"[Seed] Error seeding default accounts: {e}")
    finally:
        db.close()
