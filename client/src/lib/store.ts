import { create } from 'zustand';

// Mock Data
export const USERS = [
  // Super Admin
  { id: 'u1', name: 'Dr. Sarah Conner', roles: ['super_admin'], email: 'sarah@campus.one', avatar: 'https://i.pravatar.cc/150?u=1', title: 'Dean of Technology' },
  
  // Computer Science Dept
  { id: 'u3', name: 'Alice Johnson', roles: ['dept_admin', 'faculty'], dept: 'Computer Science', email: 'alice@cs.campus.one', avatar: 'https://i.pravatar.cc/150?u=3', reportsTo: 'u1', title: 'Head of CS' },
  { id: 'u10', name: 'Jennifer Martinez', roles: ['staff'], dept: 'Computer Science', email: 'jennifer@cs.campus.one', avatar: 'https://i.pravatar.cc/150?u=30', reportsTo: 'u3', title: 'Department Coordinator' },
  { id: 'u6', name: 'Prof. Alan Turing', roles: ['faculty'], dept: 'Computer Science', email: 'alan@cs.campus.one', avatar: 'https://i.pravatar.cc/150?u=6', reportsTo: 'u3', title: 'Senior Professor' },
  { id: 'u7', name: 'Dr. Grace Hopper', roles: ['faculty'], dept: 'Computer Science', email: 'grace@cs.campus.one', avatar: 'https://i.pravatar.cc/150?u=7', reportsTo: 'u3', title: 'Associate Professor' },
  { id: 'u5', name: 'Emily Blunt', roles: ['student', 'faculty'], dept: 'Computer Science', email: 'emily@student.campus.one', avatar: 'https://i.pravatar.cc/150?u=5', reportsTo: 'u6', title: 'PhD Student' },
  { id: 'u8', name: 'David Lightman', roles: ['student'], dept: 'Computer Science', email: 'david@student.campus.one', avatar: 'https://i.pravatar.cc/150?u=8', reportsTo: 'u6', title: 'Undergrad' },

  // History Dept
  { id: 'u9', name: 'Dr. Henry Jones', roles: ['dept_admin'], dept: 'History', email: 'henry@hist.campus.one', avatar: 'https://i.pravatar.cc/150?u=9', reportsTo: 'u1', title: 'Head of History' },
  { id: 'u11', name: 'Patricia Williams', roles: ['staff'], dept: 'History', email: 'patricia@hist.campus.one', avatar: 'https://i.pravatar.cc/150?u=32', reportsTo: 'u9', title: 'Archives Manager' },
  { id: 'u4', name: 'Dr. Robert Langdon', roles: ['faculty'], dept: 'History', email: 'robert@hist.campus.one', avatar: 'https://i.pravatar.cc/150?u=4', reportsTo: 'u9', title: 'Professor of Symbology' },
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

type User = {
  id: string;
  name: string;
  roles: string[];
  email: string;
  avatar: string;
  dept?: string;
};

interface AppState {
  currentUser: User | null;
  currentRole: string | null;
  isAuthenticated: boolean;
  login: (email: string, role: string) => void;
  logout: () => void;
  switchRole: (role: string) => void;
}

export const useStore = create<AppState>((set) => ({
  currentUser: null,
  currentRole: null,
  isAuthenticated: false,
  login: (email, role) => {
    // Mock login logic - finds user by role for demo purposes
    // In real app, we'd find by email/password, then let them pick role
    // Here we find a user that HAS this role
    const user = USERS.find(u => u.roles.includes(role)) || USERS[0];
    set({ currentUser: user, currentRole: role, isAuthenticated: true });
  },
  logout: () => set({ currentUser: null, currentRole: null, isAuthenticated: false }),
  switchRole: (role) => set({ currentRole: role }),
}));
