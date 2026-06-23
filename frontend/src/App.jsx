import React, { useState, useEffect, useMemo } from 'react';
import { Plus, Search, Filter, Moon, Sun, ClipboardCheck, AlertTriangle, LogOut, User } from 'lucide-react';
import { AuthProvider, useAuth } from './context/AuthContext';
import Dashboard from './components/Dashboard';
import Board from './components/Board';
import TaskModal from './components/TaskModal';
import Login from './components/Login';
import Register from './components/Register';
import AnalyticsView from './components/AnalyticsView';
import UserManagement from './components/UserManagement';

const API_BASE = 'http://localhost:8000';

function KanbanApp() {
  const { token, user, logout, isAdmin } = useAuth();
  const [tasks, setTasks] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [apiError, setApiError] = useState('');

  // UI Tabs & Views
  const [activeTab, setActiveTab] = useState('board'); // 'board' | 'analytics' | 'users'
  const [showRegister, setShowRegister] = useState(false);

  // Search & Filter State
  const [searchQuery, setSearchQuery] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');

  // Modals
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [darkMode, setDarkMode] = useState(() => {
    const saved = localStorage.getItem('theme');
    if (saved) return saved === 'dark';
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  });

  // Sync Dark Mode classes
  useEffect(() => {
    if (darkMode) {
      document.body.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      document.body.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  }, [darkMode]);

  // ── Data fetching ────────────────────────────────────────────────

  const fetchTasks = async () => {
    if (!token) return;
    setLoading(true);
    setApiError('');
    try {
      const response = await fetch(`${API_BASE}/tasks`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) {
        if (response.status === 401) { logout(); return; }
        throw new Error('Failed to fetch tasks');
      }
      setTasks(await response.json());
    } catch (err) {
      console.error(err);
      setApiError('Could not retrieve tasks from server. Please verify database connection.');
    } finally {
      setLoading(false);
    }
  };

  // Fetch system users for assignee dropdown (only meaningful for admins)
  const fetchUsers = async () => {
    if (!token) return;
    try {
      const response = await fetch(`${API_BASE}/users`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (response.ok) setUsers(await response.json());
    } catch (err) {
      console.error('Error loading users', err);
    }
  };

  useEffect(() => {
    if (token) {
      fetchTasks();
      fetchUsers();
    }
  }, [token]);

  // ── Local reactive search/filters ────────────────────────────────
  // Must be defined before early return to maintain hook order
  const filteredTasks = useMemo(() => {
    return tasks.filter((task) => {
      const matchesSearch   = task.title.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesPriority = priorityFilter === 'All' || task.priority === priorityFilter;
      const matchesStatus   = statusFilter   === 'All' || task.status   === statusFilter;
      return matchesSearch && matchesPriority && matchesStatus;
    });
  }, [tasks, searchQuery, priorityFilter, statusFilter]);

  // ── Auth guard ───────────────────────────────────────────────────
  if (!token) {
    return showRegister
      ? <Register onSwitchToLogin={() => setShowRegister(false)} />
      : <Login    onSwitchToRegister={() => setShowRegister(true)} />;
  }

  // ── Task handlers ────────────────────────────────────────────────

  const handleModalSubmit = async (taskData) => {
    try {
      const payload = {
        ...taskData,
        description:  taskData.description?.trim?.() || null,
        due_date:     taskData.due_date     || null,
        assignee_id:  taskData.assignee_id  || null,
      };

      let response;
      if (editingTask) {
        response = await fetch(`${API_BASE}/tasks/${editingTask.id}`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(payload),
        });
      } else {
        response = await fetch(`${API_BASE}/tasks`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(payload),
        });
      }

      if (!response.ok) {
        let detail = 'Failed to save task';
        try { detail = (await response.json())?.detail || detail; } catch (_) {}
        throw new Error(detail);
      }

      setIsModalOpen(false);
      setEditingTask(null);
      fetchTasks();
      // Re-fetch users in case a new user registered (keeps dropdown fresh)
      fetchUsers();
    } catch (err) {
      console.error(err);
      alert(`Error saving task: ${err.message}`);
    }
  };

  const handleTaskStatusChange = async (taskId, newStatus) => {
    const originalTasks = [...tasks];
    setTasks((prev) =>
      prev.map((t) => (t.id === taskId ? { ...t, status: newStatus, updated_at: new Date().toISOString() } : t))
    );

    try {
      const response = await fetch(`${API_BASE}/tasks/${taskId}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status: newStatus }),
      });
      if (!response.ok) {
        const errBody = await response.json().catch(() => ({}));
        throw new Error(errBody?.detail || 'Failed to update task status');
      }
      fetchTasks();
    } catch (err) {
      console.error(err);
      setTasks(originalTasks);
      alert(`Could not update status: ${err.message}`);
    }
  };

  const handleDeleteTask = async (taskId) => {
    if (!window.confirm('Are you sure you want to delete this task?')) return;

    const originalTasks = [...tasks];
    setTasks((prev) => prev.filter((t) => t.id !== taskId));

    try {
      const response = await fetch(`${API_BASE}/tasks/${taskId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) throw new Error('Failed to delete task');
    } catch (err) {
      console.error(err);
      setTasks(originalTasks);
      alert('Could not delete task. Restoring.');
    }
  };

  const handleEditTaskClick = (task) => {
    setEditingTask(task);
    setIsModalOpen(true);
  };

  const handleCreateTaskClick = () => {
    setEditingTask(null);
    setIsModalOpen(true);
  };

  // Guard: if user switches tab to admin-only area, redirect back to board
  const safeActiveTab = !isAdmin && (activeTab === 'analytics' || activeTab === 'users')
    ? 'board'
    : activeTab;

  return (
    <div className="min-h-screen pb-12 bg-bg-light dark:bg-bg-dark text-txt-light dark:text-txt-dark">
      {/* ── Header ────────────────────────────────────────────────── */}
      <header className="sticky top-0 z-40 bg-card-light/80 dark:bg-card-dark/80 backdrop-blur-md border-b border-border-light dark:border-border-dark px-6 py-4 shadow-sm">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-primary rounded-kanban text-white">
              <ClipboardCheck className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-extrabold tracking-tight bg-gradient-to-r from-primary to-blue-600 bg-clip-text text-transparent">
                KanbanFlow
              </h1>
              <p className="text-[10px] text-txt-muted dark:text-txt-mutedDark uppercase tracking-wider font-semibold">
                Team Workspace
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            {/* User/Role chip */}
            {user && (
              <div className="hidden md:flex items-center gap-2 text-xs font-semibold px-3 py-1.5 rounded-full bg-slate-100 dark:bg-slate-800 text-txt-muted dark:text-txt-mutedDark">
                <User className="w-3.5 h-3.5 text-primary" />
                <span>{user.name}</span>
                <span className={`ml-1 px-1.5 py-0.5 rounded-full text-[9px] font-bold uppercase ${
                  isAdmin
                    ? 'bg-warning/20 text-warning'
                    : 'bg-primary/20 text-primary'
                }`}>
                  {isAdmin ? 'Admin' : 'User'}
                </span>
              </div>
            )}

            {/* Dark Mode Toggle */}
            <button
              id="toggle-dark-mode"
              onClick={() => setDarkMode(!darkMode)}
              className="p-2.5 rounded-kanban border border-border-light dark:border-border-dark text-txt-muted hover:text-txt-light dark:hover:text-txt-dark hover:bg-slate-100 dark:hover:bg-slate-800 transition-all"
              title={darkMode ? 'Switch to Light' : 'Switch to Dark'}
            >
              {darkMode ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
            </button>

            {/* Create Task — admin only, visible on board tab */}
            {isAdmin && safeActiveTab === 'board' && (
              <button
                id="create-task-btn"
                onClick={handleCreateTaskClick}
                className="flex items-center gap-2 px-5 py-2.5 rounded-kanban bg-primary hover:bg-primary-hover text-white font-semibold text-sm shadow-md hover:shadow-lg transition-all"
              >
                <Plus className="w-4 h-4" />
                <span>Create Task</span>
              </button>
            )}

            {/* Logout */}
            <button
              id="logout-btn"
              onClick={logout}
              className="p-2.5 rounded-kanban border border-danger/20 text-danger hover:bg-danger/10 transition-all"
              title="Sign Out"
            >
              <LogOut className="w-5 h-5" />
            </button>
          </div>
        </div>
      </header>

      {/* ── Main Content ──────────────────────────────────────────── */}
      <main className="max-w-7xl mx-auto px-6 mt-8">

        {/* API Error notification */}
        {apiError && (
          <div className="mb-6 flex items-center gap-3 p-4 bg-danger/10 text-danger rounded-kanban border border-danger/20">
            <AlertTriangle className="w-6 h-6 flex-shrink-0" />
            <div>
              <p className="font-bold text-sm">Server Query Failure</p>
              <p className="text-xs mt-0.5">{apiError}</p>
            </div>
            <button
              onClick={fetchTasks}
              className="ml-auto px-3.5 py-1.5 bg-danger text-white rounded-kanban text-xs font-bold hover:bg-danger-dark transition-all"
            >
              Retry
            </button>
          </div>
        )}

        {/* Dashboard + Tab navigation */}
        <Dashboard
          tasks={tasks}
          activeTab={safeActiveTab}
          onTabChange={setActiveTab}
        />

        {/* ── Tab Content ──────────────────────────────────────── */}

        {safeActiveTab === 'board' && (
          <>
            {/* Filters */}
            <section className="flex flex-col md:flex-row gap-4 justify-between items-center mb-6 p-4 bg-card-light dark:bg-card-dark border border-border-light dark:border-border-dark rounded-kanban shadow-sm">
              <div className="relative w-full md:max-w-md">
                <Search className="absolute left-3 top-3 w-4 h-4 text-txt-muted" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search tasks by title..."
                  className="w-full pl-10 pr-4 py-2 rounded-kanban border border-border-light dark:border-border-dark bg-slate-50 dark:bg-slate-900/50 text-txt-light dark:text-txt-dark focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent text-sm transition-all"
                />
              </div>

              <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
                <div className="flex items-center gap-2 text-xs text-txt-muted dark:text-txt-mutedDark">
                  <Filter className="w-3.5 h-3.5" />
                  <span>Filters:</span>
                </div>

                {/* Priority filter */}
                <select
                  value={priorityFilter}
                  onChange={(e) => setPriorityFilter(e.target.value)}
                  className="px-3 py-1.5 rounded-kanban border border-border-light dark:border-border-dark bg-slate-50 dark:bg-slate-900/50 text-txt-light dark:text-txt-dark focus:outline-none text-xs"
                >
                  <option value="All">All Priorities</option>
                  <option value="Critical">Critical</option>
                  <option value="High">High</option>
                  <option value="Medium">Medium</option>
                  <option value="Low">Low</option>
                </select>

                {/* Status filter */}
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="px-3 py-1.5 rounded-kanban border border-border-light dark:border-border-dark bg-slate-50 dark:bg-slate-900/50 text-txt-light dark:text-txt-dark focus:outline-none text-xs"
                >
                  <option value="All">All Statuses</option>
                  <option value="To Do">To Do</option>
                  <option value="In Progress">In Progress</option>
                  <option value="Blocked">Blocked</option>
                  <option value="Done">Done</option>
                </select>

                {(searchQuery || priorityFilter !== 'All' || statusFilter !== 'All') && (
                  <button
                    onClick={() => { setSearchQuery(''); setPriorityFilter('All'); setStatusFilter('All'); }}
                    className="text-xs text-primary font-semibold hover:text-primary-hover transition-colors"
                  >
                    Clear All
                  </button>
                )}
              </div>
            </section>

            {/* Board columns */}
            {loading ? (
              <div className="flex flex-col items-center justify-center py-24 gap-3">
                <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin" />
                <p className="text-sm font-medium text-txt-muted">Loading tasks...</p>
              </div>
            ) : (
              <Board
                tasks={filteredTasks}
                onTaskStatusChange={handleTaskStatusChange}
                onEditTask={handleEditTaskClick}
                onDeleteTask={handleDeleteTask}
                isAdmin={isAdmin}
                currentUser={user}
              />
            )}
          </>
        )}

        {safeActiveTab === 'analytics' && isAdmin && (
          <AnalyticsView token={token} />
        )}

        {safeActiveTab === 'users' && isAdmin && (
          <UserManagement />
        )}
      </main>

      {/* Task Modal */}
      <TaskModal
        isOpen={isModalOpen}
        onClose={() => { setIsModalOpen(false); setEditingTask(null); }}
        onSubmit={handleModalSubmit}
        task={editingTask}
        users={users}
      />
    </div>
  );
}

// Global wrap inside Auth Context
export default function App() {
  return (
    <AuthProvider>
      <KanbanApp />
    </AuthProvider>
  );
}
