from fastapi import FastAPI, Depends, HTTPException, Query, status
from fastapi.security import OAuth2PasswordRequestForm
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from typing import List, Optional
from datetime import date, timedelta
from . import database, models, schemas, crud, auth

# Create database tables
models.Base.metadata.create_all(bind=database.engine)

# Seed default accounts (admin + 4 users) on startup
database.seed_default_users()

app = FastAPI(title="Kanban Board API — RBAC Edition")

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ─── AUTH ENDPOINTS ──────────────────────────────────────────────────────────

@app.post("/auth/register", response_model=schemas.UserResponse, status_code=status.HTTP_201_CREATED)
def register_user(user: schemas.UserCreate, db: Session = Depends(database.get_db)):
    db_user = crud.get_user_by_email(db, email=user.email)
    if db_user:
        raise HTTPException(status_code=400, detail="Email already registered")
    return crud.create_user(db=db, user=user)

@app.post("/auth/login", response_model=schemas.TokenResponse)
def login_for_access_token(
    form_data: OAuth2PasswordRequestForm = Depends(),
    db: Session = Depends(database.get_db)
):
    user = crud.authenticate_user(db, email=form_data.username, password=form_data.password)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    access_token = auth.create_access_token(data={"sub": user.email})
    return {"access_token": access_token, "token_type": "bearer"}

@app.get("/auth/me", response_model=schemas.UserResponse)
def read_users_me(current_user: models.User = Depends(auth.get_current_user)):
    return current_user

# ─── USER ENDPOINTS ──────────────────────────────────────────────────────────

@app.get("/users", response_model=List[schemas.UserResponse])
def read_users(
    db: Session = Depends(database.get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    """Get all users — used to populate Assignee dropdowns and the User Management page."""
    return crud.get_users(db)

@app.get("/users/{user_id}", response_model=schemas.UserResponse)
def read_user(
    user_id: int,
    db: Session = Depends(database.get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    db_user = crud.get_user(db, user_id)
    if db_user is None:
        raise HTTPException(status_code=404, detail="User not found")
    return db_user

@app.patch("/users/{user_id}/role", response_model=schemas.UserResponse)
def update_user_role(
    user_id: int,
    role_update: schemas.UserUpdateRole,
    db: Session = Depends(database.get_db),
    current_user: models.User = Depends(auth.require_admin)
):
    """Admin-only: promote or demote a user's role."""
    # Prevent demoting the root admin account
    target = crud.get_user(db, user_id)
    if target is None:
        raise HTTPException(status_code=404, detail="User not found")
    if target.email == "admin@kanban.com" and role_update.role != "admin":
        raise HTTPException(status_code=400, detail="Cannot change the role of the root admin account")
    
    updated = crud.update_user_role(db, user_id, role_update.role)
    return updated

@app.delete("/users/{user_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_user(
    user_id: int,
    db: Session = Depends(database.get_db),
    current_user: models.User = Depends(auth.require_admin)
):
    """Admin-only: delete a user. Cannot delete self or the root admin account."""
    target = crud.get_user(db, user_id)
    if target is None:
        raise HTTPException(status_code=404, detail="User not found")
    if target.id == current_user.id:
        raise HTTPException(status_code=400, detail="You cannot delete your own account")
    if target.email == "admin@kanban.com":
        raise HTTPException(status_code=400, detail="The root admin account cannot be deleted")

    crud.delete_user(db, user_id)
    return None

# ─── TASK ENDPOINTS ──────────────────────────────────────────────────────────

@app.get("/tasks", response_model=List[schemas.TaskResponse])
def read_tasks(
    title: Optional[str] = Query(None, description="Search by task title"),
    priority: Optional[str] = Query(None, description="Filter by priority (Low, Medium, High, Critical)"),
    status: Optional[str] = Query(None, description="Filter by status (To Do, In Progress, Blocked, Done)"),
    db: Session = Depends(database.get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    """Admins see all tasks; regular users see only tasks assigned to them."""
    if current_user.role == "admin":
        return crud.get_tasks(db, title=title, priority=priority, status=status)

    # Non-admin: only see tasks assigned to them
    query = db.query(models.Task)
    if title:
        query = query.filter(models.Task.title.ilike(f"%{title}%"))
    if priority:
        query = query.filter(models.Task.priority == priority)
    if status:
        query = query.filter(models.Task.status == status)

    return (
        query
        .filter(models.Task.assignee_id == current_user.id)
        .order_by(models.Task.created_at.desc())
        .all()
    )

@app.get("/tasks/{task_id}", response_model=schemas.TaskResponse)
def read_task(
    task_id: int,
    db: Session = Depends(database.get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    db_task = crud.get_task(db, task_id=task_id)
    if db_task is None:
        raise HTTPException(status_code=404, detail="Task not found")
    # Non-admin users can only read their own assigned tasks
    if current_user.role != "admin" and db_task.assignee_id != current_user.id:
        raise HTTPException(status_code=403, detail="You do not have permission to view this task")
    return db_task

@app.post("/tasks", response_model=schemas.TaskResponse, status_code=status.HTTP_201_CREATED)
def create_task(
    task: schemas.TaskCreate,
    db: Session = Depends(database.get_db),
    current_user: models.User = Depends(auth.require_admin)
):
    """Admin-only: create a new task."""
    valid_priorities = {"Low", "Medium", "High", "Critical"}
    valid_statuses = {"To Do", "In Progress", "Blocked", "Done"}

    if task.priority not in valid_priorities:
        raise HTTPException(status_code=400, detail=f"Priority must be one of {sorted(valid_priorities)}")
    if task.status not in valid_statuses:
        raise HTTPException(status_code=400, detail=f"Status must be one of {sorted(valid_statuses)}")

    if task.assignee_id is not None:
        assignee = crud.get_user(db, task.assignee_id)
        if not assignee:
            raise HTTPException(status_code=400, detail="Assignee user does not exist")

    return crud.create_task(db=db, task=task, created_by_id=current_user.id)

@app.put("/tasks/{task_id}", response_model=schemas.TaskResponse)
def update_task(
    task_id: int,
    task_update: schemas.TaskUpdate,
    db: Session = Depends(database.get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    """
    Update a task.
    - Admins can update any field on any task.
    - Regular users can only update the status of their own assigned tasks.
    """
    db_task = crud.get_task(db, task_id=task_id)
    if db_task is None:
        raise HTTPException(status_code=404, detail="Task not found")

    if current_user.role != "admin":
        # Non-admins may only update their own assigned tasks
        if db_task.assignee_id != current_user.id:
            raise HTTPException(status_code=403, detail="You can only update tasks assigned to you")
        # Non-admins may only change the status field
        update_data = task_update.model_dump(exclude_unset=True)
        allowed_fields = {"status"}
        forbidden = set(update_data.keys()) - allowed_fields
        if forbidden:
            raise HTTPException(
                status_code=403,
                detail=f"You are not allowed to change: {', '.join(sorted(forbidden))}"
            )

    # Admin path — validate values
    valid_priorities = {"Low", "Medium", "High", "Critical"}
    valid_statuses = {"To Do", "In Progress", "Blocked", "Done"}

    if task_update.priority and task_update.priority not in valid_priorities:
        raise HTTPException(status_code=400, detail=f"Priority must be one of {sorted(valid_priorities)}")
    if task_update.status and task_update.status not in valid_statuses:
        raise HTTPException(status_code=400, detail=f"Status must be one of {sorted(valid_statuses)}")

    if task_update.assignee_id is not None:
        assignee = crud.get_user(db, task_update.assignee_id)
        if not assignee:
            raise HTTPException(status_code=400, detail="Assignee user does not exist")

    updated = crud.update_task(db=db, task_id=task_id, task_update=task_update)
    return updated

@app.patch("/tasks/{task_id}/status", response_model=schemas.TaskResponse)
def update_task_status(
    task_id: int,
    status_update: schemas.TaskStatusUpdate,
    db: Session = Depends(database.get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    valid_statuses = {"To Do", "In Progress", "Blocked", "Done"}
    if status_update.status not in valid_statuses:
        raise HTTPException(status_code=400, detail=f"Status must be one of {sorted(valid_statuses)}")

    db_task = crud.get_task(db, task_id=task_id)
    if db_task is None:
        raise HTTPException(status_code=404, detail="Task not found")

    # Non-admin may only update tasks assigned to them
    if current_user.role != "admin" and db_task.assignee_id != current_user.id:
        raise HTTPException(status_code=403, detail="You can only update the status of tasks assigned to you")

    updated = crud.update_task_status(db=db, task_id=task_id, status=status_update.status)
    return updated

@app.patch("/tasks/{task_id}/assign", response_model=schemas.TaskResponse)
def assign_task(
    task_id: int,
    assignee_id: int,
    db: Session = Depends(database.get_db),
    current_user: models.User = Depends(auth.require_admin)
):
    """Admin-only: assign a task to a user."""
    db_task = crud.get_task(db, task_id=task_id)
    if db_task is None:
        raise HTTPException(status_code=404, detail="Task not found")

    assignee = crud.get_user(db, assignee_id)
    if not assignee:
        raise HTTPException(status_code=400, detail="User does not exist")

    db_task.assignee_id = assignee_id
    db.commit()
    db.refresh(db_task)
    return db_task

@app.delete("/tasks/{task_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_task(
    task_id: int,
    db: Session = Depends(database.get_db),
    current_user: models.User = Depends(auth.require_admin)
):
    """Admin-only: delete a task."""
    success = crud.delete_task(db=db, task_id=task_id)
    if not success:
        raise HTTPException(status_code=404, detail="Task not found")
    return None

# ─── ANALYTICS ENDPOINTS ─────────────────────────────────────────────────────

@app.get("/analytics/summary")
def get_analytics_summary(
    db: Session = Depends(database.get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    all_tasks = db.query(models.Task).all()
    today = date.today()

    total = len(all_tasks)
    completed = sum(1 for t in all_tasks if t.status == "Done")
    active = sum(1 for t in all_tasks if t.status == "In Progress")
    blocked = sum(1 for t in all_tasks if t.status == "Blocked")

    overdue = sum(
        1 for t in all_tasks
        if t.status != "Done" and t.due_date and t.due_date < today
    )

    total_users = db.query(models.User).count()

    return {
        "total_tasks": total,
        "completed_tasks": completed,
        "active_tasks": active,
        "blocked_tasks": blocked,
        "overdue_tasks": overdue,
        "total_users": total_users,
    }

@app.get("/analytics/completion-trend")
def get_completion_trend(
    db: Session = Depends(database.get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    completed_tasks = db.query(models.Task).filter(models.Task.status == "Done").all()
    today = date.today()

    trend = []
    for i in range(3, -1, -1):
        start_date = today - timedelta(days=today.weekday() + 7 * i)
        end_date = start_date + timedelta(days=6)
        count = sum(
            1 for t in completed_tasks
            if start_date <= (t.updated_at.date() if t.updated_at else t.created_at.date()) <= end_date
        )
        week_label = f"Wk -{i}" if i > 0 else "Current Wk"
        trend.append({"week": week_label, "completed": count})

    return trend

@app.get("/analytics/workload")
def get_workload_distribution(
    db: Session = Depends(database.get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    users = db.query(models.User).all()
    workload = []
    for u in users:
        count = db.query(models.Task).filter(models.Task.assignee_id == u.id).count()
        workload.append({"assignee": u.name, "tasks": count})

    unassigned = db.query(models.Task).filter(models.Task.assignee_id == None).count()
    if unassigned > 0 or len(workload) == 0:
        workload.append({"assignee": "Unassigned", "tasks": unassigned})

    return workload

@app.get("/analytics/velocity")
def get_velocity_tracking(
    db: Session = Depends(database.get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    completed_tasks = db.query(models.Task).filter(models.Task.status == "Done").all()
    today = date.today()

    velocity = []
    for i in range(3, -1, -1):
        start_date = today - timedelta(days=today.weekday() + 7 * i)
        end_date = start_date + timedelta(days=6)
        count = sum(
            1 for t in completed_tasks
            if start_date <= (t.updated_at.date() if t.updated_at else t.created_at.date()) <= end_date
        )
        week_label = f"Wk -{i}" if i > 0 else "Current Wk"
        velocity.append({"week": week_label, "completed": count})

    return velocity
