import { create } from 'zustand';

// Mock Data
export const USERS = [
  { id: 'u1', name: 'Dr. Sarah Conner', role: 'super_admin', email: 'sarah@campus.one', avatar: 'https://i.pravatar.cc/150?u=1' },
  { id: 'u2', name: 'Prof. John Smith', role: 'org_admin', email: 'john@campus.one', avatar: 'https://i.pravatar.cc/150?u=2' },
  { id: 'u3', name: 'Alice Johnson', role: 'dept_admin', dept: 'Computer Science', email: 'alice@cs.campus.one', avatar: 'https://i.pravatar.cc/150?u=3' },
  { id: 'u4', name: 'Dr. Robert Langdon', role: 'faculty', dept: 'History', email: 'robert@hist.campus.one', avatar: 'https://i.pravatar.cc/150?u=4' },
  { id: 'u5', name: 'Emily Blunt', role: 'student', dept: 'Computer Science', email: 'emily@student.campus.one', avatar: 'https://i.pravatar.cc/150?u=5' },
];

export const COURSES = [
  { id: 'c1', code: 'CS101', name: 'Intro to Computer Science', facultyId: 'u4', schedule: 'Mon/Wed 10:00 AM', room: 'Bld-A 101' },
  { id: 'c2', code: 'HIS202', name: 'Modern European History', facultyId: 'u4', schedule: 'Tue/Thu 02:00 PM', room: 'Bld-B 204' },
  { id: 'c3', code: 'ENG301', name: 'Advanced Algorithms', facultyId: 'u3', schedule: 'Fri 09:00 AM', room: 'Bld-A 105' },
];

export const RECENT_ATTENDANCE = [
  { id: 'a1', courseId: 'c1', studentCount: 45, presentCount: 42, date: '2025-05-20', status: 'completed' },
  { id: 'a2', courseId: 'c2', studentCount: 30, presentCount: 28, date: '2025-05-20', status: 'completed' },
  { id: 'a3', courseId: 'c3', studentCount: 50, presentCount: 0, date: '2025-05-21', status: 'pending' },
];

export const NOTIFICATIONS = [
  { id: 'n1', title: 'System Maintenance', message: 'Scheduled maintenance on Sunday at 2 AM.', type: 'info', date: '2h ago' },
  { id: 'n2', title: 'Emergency Drill', message: 'Fire drill scheduled for tomorrow noon.', type: 'alert', date: '5h ago' },
];

export const ALERTS = [
  { id: 'alt1', type: 'Fire', location: 'Building A', time: '10:30 AM', status: 'Active' },
];

type User = typeof USERS[0];

interface AppState {
  currentUser: User | null;
  isAuthenticated: boolean;
  login: (email: string, role: string) => void;
  logout: () => void;
}

export const useStore = create<AppState>((set) => ({
  currentUser: null,
  isAuthenticated: false,
  login: (email, role) => {
    // Mock login logic - finds user by role for demo purposes
    const user = USERS.find(u => u.role === role) || USERS[0];
    set({ currentUser: user, isAuthenticated: true });
  },
  logout: () => set({ currentUser: null, isAuthenticated: false }),
}));
