import { create } from 'zustand';

// User data synced with database IDs
export const USERS = [
  // Super Admin
  { id: '85f73074-b5e0-49c0-b2a2-b853cee7e4c9', name: 'Dr. Sarah Conner', roles: ['super_admin'], email: 'sarah@campus.one', avatar: 'https://i.pravatar.cc/150?u=1', title: 'Dean of Technology' },
  
  // Computer Science Dept
  { id: '71751dc7-1d31-4d71-80c9-d8b0b9ff4059', name: 'Alice Johnson', roles: ['dept_admin', 'faculty'], dept: 'Computer Science', email: 'alice@cs.campus.one', avatar: 'https://i.pravatar.cc/150?u=3', reportsTo: '85f73074-b5e0-49c0-b2a2-b853cee7e4c9', title: 'Head of CS' },
  { id: '282b88f3-0339-4e70-8774-8c02a92affe8', name: 'Jennifer Martinez', roles: ['staff'], dept: 'Computer Science', email: 'jennifer@cs.campus.one', avatar: 'https://i.pravatar.cc/150?u=30', reportsTo: '71751dc7-1d31-4d71-80c9-d8b0b9ff4059', title: 'Department Coordinator' },
  { id: '97cbcda5-5267-4db0-9bb2-ec28df5d1bc9', name: 'Prof. Alan Turing', roles: ['faculty'], dept: 'Computer Science', email: 'alan@cs.campus.one', avatar: 'https://i.pravatar.cc/150?u=6', reportsTo: '71751dc7-1d31-4d71-80c9-d8b0b9ff4059', title: 'Senior Professor' },
  { id: 'bf4b781b-d55e-4c27-9d20-a1f2f3fa9445', name: 'Dr. Grace Hopper', roles: ['faculty'], dept: 'Computer Science', email: 'grace@cs.campus.one', avatar: 'https://i.pravatar.cc/150?u=7', reportsTo: '71751dc7-1d31-4d71-80c9-d8b0b9ff4059', title: 'Associate Professor' },
  { id: 'c4d6312b-d5d5-4e45-b1fd-351aed274edb', name: 'Emily Blunt', roles: ['student'], dept: 'Computer Science', email: 'emily@student.campus.one', avatar: 'https://i.pravatar.cc/150?u=5', reportsTo: '97cbcda5-5267-4db0-9bb2-ec28df5d1bc9', title: 'PhD Student' },
  { id: '066fb342-442e-4390-a91c-45af9729591e', name: 'David Lightman', roles: ['student'], dept: 'Computer Science', email: 'david@student.campus.one', avatar: 'https://i.pravatar.cc/150?u=8', reportsTo: '97cbcda5-5267-4db0-9bb2-ec28df5d1bc9', title: 'Undergrad' },

  // History Dept
  { id: '88d91af2-b0a4-4ea6-8b15-8c0611fad4e6', name: 'Dr. Henry Jones', roles: ['dept_admin'], dept: 'History', email: 'henry@hist.campus.one', avatar: 'https://i.pravatar.cc/150?u=9', reportsTo: '85f73074-b5e0-49c0-b2a2-b853cee7e4c9', title: 'Head of History' },
  { id: 'f88acdae-475e-4dcd-ad0d-601ba0d036ea', name: 'Patricia Williams', roles: ['staff'], dept: 'History', email: 'patricia@hist.campus.one', avatar: 'https://i.pravatar.cc/150?u=32', reportsTo: '88d91af2-b0a4-4ea6-8b15-8c0611fad4e6', title: 'Archives Manager' },
  { id: '9c871790-6cf8-4dd2-8dbc-7b5a5b8d3c91', name: 'Dr. Robert Langdon', roles: ['faculty'], dept: 'History', email: 'robert@hist.campus.one', avatar: 'https://i.pravatar.cc/150?u=4', reportsTo: '88d91af2-b0a4-4ea6-8b15-8c0611fad4e6', title: 'Professor of Symbology' },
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
  title?: string;
  phone?: string;
  reportsTo?: string;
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
