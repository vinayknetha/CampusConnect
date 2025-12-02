import { create } from 'zustand';

// Demo Users - Password for all users is: password
// Organized by Department and Role
export const USERS = [
  // ═══════════════════════════════════════════════════════════════
  // SUPER ADMIN (University-wide access)
  // ═══════════════════════════════════════════════════════════════
  { 
    id: '85f73074-b5e0-49c0-b2a2-b853cee7e4c9', 
    name: 'Dr. Sarah Conner', 
    roles: ['super_admin'], 
    email: 'sarah@campus.one', 
    avatar: 'https://i.pravatar.cc/150?u=1', 
    title: 'Dean of Technology',
    phone: '+1 (555) 100-0001'
  },
  
  // ═══════════════════════════════════════════════════════════════
  // COMPUTER SCIENCE DEPARTMENT
  // ═══════════════════════════════════════════════════════════════
  // Dept Admin
  { 
    id: '71751dc7-1d31-4d71-80c9-d8b0b9ff4059', 
    name: 'Alice Johnson', 
    roles: ['dept_admin', 'faculty'], 
    dept: 'Computer Science', 
    email: 'alice@cs.campus.one', 
    avatar: 'https://i.pravatar.cc/150?u=3', 
    reportsTo: '85f73074-b5e0-49c0-b2a2-b853cee7e4c9', 
    title: 'Head of Computer Science',
    phone: '+1 (555) 200-0001'
  },
  // Staff
  { 
    id: '282b88f3-0339-4e70-8774-8c02a92affe8', 
    name: 'Jennifer Martinez', 
    roles: ['staff'], 
    dept: 'Computer Science', 
    email: 'jennifer@cs.campus.one', 
    avatar: 'https://i.pravatar.cc/150?u=30', 
    reportsTo: '71751dc7-1d31-4d71-80c9-d8b0b9ff4059', 
    title: 'Department Coordinator',
    phone: '+1 (555) 200-0002'
  },
  // Faculty
  { 
    id: '97cbcda5-5267-4db0-9bb2-ec28df5d1bc9', 
    name: 'Prof. Alan Turing', 
    roles: ['faculty'], 
    dept: 'Computer Science', 
    email: 'alan@cs.campus.one', 
    avatar: 'https://i.pravatar.cc/150?u=6', 
    reportsTo: '71751dc7-1d31-4d71-80c9-d8b0b9ff4059', 
    title: 'Senior Professor',
    phone: '+1 (555) 200-0003'
  },
  { 
    id: 'bf4b781b-d55e-4c27-9d20-a1f2f3fa9445', 
    name: 'Dr. Grace Hopper', 
    roles: ['faculty'], 
    dept: 'Computer Science', 
    email: 'grace@cs.campus.one', 
    avatar: 'https://i.pravatar.cc/150?u=7', 
    reportsTo: '71751dc7-1d31-4d71-80c9-d8b0b9ff4059', 
    title: 'Associate Professor',
    phone: '+1 (555) 200-0004'
  },
  // Students
  { 
    id: 'c4d6312b-d5d5-4e45-b1fd-351aed274edb', 
    name: 'Emily Blunt', 
    roles: ['student'], 
    dept: 'Computer Science', 
    email: 'emily@student.campus.one', 
    avatar: 'https://i.pravatar.cc/150?u=5', 
    reportsTo: '97cbcda5-5267-4db0-9bb2-ec28df5d1bc9', 
    title: 'PhD Student',
    phone: '+1 (555) 200-0010'
  },
  { 
    id: '066fb342-442e-4390-a91c-45af9729591e', 
    name: 'David Lightman', 
    roles: ['student'], 
    dept: 'Computer Science', 
    email: 'david@student.campus.one', 
    avatar: 'https://i.pravatar.cc/150?u=8', 
    reportsTo: '97cbcda5-5267-4db0-9bb2-ec28df5d1bc9', 
    title: 'Undergrad',
    phone: '+1 (555) 200-0011'
  },

  // ═══════════════════════════════════════════════════════════════
  // HISTORY DEPARTMENT
  // ═══════════════════════════════════════════════════════════════
  // Dept Admin
  { 
    id: '88d91af2-b0a4-4ea6-8b15-8c0611fad4e6', 
    name: 'Dr. Henry Jones', 
    roles: ['dept_admin'], 
    dept: 'History', 
    email: 'henry@hist.campus.one', 
    avatar: 'https://i.pravatar.cc/150?u=9', 
    reportsTo: '85f73074-b5e0-49c0-b2a2-b853cee7e4c9', 
    title: 'Head of History',
    phone: '+1 (555) 300-0001'
  },
  // Staff
  { 
    id: 'f88acdae-475e-4dcd-ad0d-601ba0d036ea', 
    name: 'Patricia Williams', 
    roles: ['staff'], 
    dept: 'History', 
    email: 'patricia@hist.campus.one', 
    avatar: 'https://i.pravatar.cc/150?u=32', 
    reportsTo: '88d91af2-b0a4-4ea6-8b15-8c0611fad4e6', 
    title: 'Archives Manager',
    phone: '+1 (555) 300-0002'
  },
  // Faculty
  { 
    id: '9c871790-6cf8-4dd2-8dbc-7b5a5b8d3c91', 
    name: 'Dr. Robert Langdon', 
    roles: ['faculty'], 
    dept: 'History', 
    email: 'robert@hist.campus.one', 
    avatar: 'https://i.pravatar.cc/150?u=4', 
    reportsTo: '88d91af2-b0a4-4ea6-8b15-8c0611fad4e6', 
    title: 'Professor of Symbology',
    phone: '+1 (555) 300-0003'
  },
  // Student
  { 
    id: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890', 
    name: 'Marcus Stone', 
    roles: ['student'], 
    dept: 'History', 
    email: 'marcus@student.campus.one', 
    avatar: 'https://i.pravatar.cc/150?u=15', 
    reportsTo: '9c871790-6cf8-4dd2-8dbc-7b5a5b8d3c91', 
    title: 'History Major',
    phone: '+1 (555) 300-0010'
  },

  // ═══════════════════════════════════════════════════════════════
  // PHYSICS DEPARTMENT
  // ═══════════════════════════════════════════════════════════════
  // Dept Admin
  { 
    id: 'phys-admin-001', 
    name: 'Dr. Albert Einstein', 
    roles: ['dept_admin', 'faculty'], 
    dept: 'Physics', 
    email: 'albert@phys.campus.one', 
    avatar: 'https://i.pravatar.cc/150?u=20', 
    reportsTo: '85f73074-b5e0-49c0-b2a2-b853cee7e4c9', 
    title: 'Head of Physics',
    phone: '+1 (555) 400-0001'
  },
  // Staff
  { 
    id: 'phys-staff-001', 
    name: 'Thomas Edison', 
    roles: ['staff'], 
    dept: 'Physics', 
    email: 'thomas@phys.campus.one', 
    avatar: 'https://i.pravatar.cc/150?u=21', 
    reportsTo: 'phys-admin-001', 
    title: 'Lab Manager',
    phone: '+1 (555) 400-0002'
  },
  // Faculty
  { 
    id: 'phys-fac-001', 
    name: 'Dr. Marie Curie', 
    roles: ['faculty'], 
    dept: 'Physics', 
    email: 'marie@phys.campus.one', 
    avatar: 'https://i.pravatar.cc/150?u=22', 
    reportsTo: 'phys-admin-001', 
    title: 'Professor of Nuclear Physics',
    phone: '+1 (555) 400-0003'
  },
  // Student
  { 
    id: 'phys-stu-001', 
    name: 'Richard Feynman Jr.', 
    roles: ['student'], 
    dept: 'Physics', 
    email: 'richard@student.campus.one', 
    avatar: 'https://i.pravatar.cc/150?u=23', 
    reportsTo: 'phys-fac-001', 
    title: 'Physics Major',
    phone: '+1 (555) 400-0010'
  },

  // ═══════════════════════════════════════════════════════════════
  // MATHEMATICS DEPARTMENT
  // ═══════════════════════════════════════════════════════════════
  // Dept Admin
  { 
    id: 'math-admin-001', 
    name: 'Dr. Katherine Johnson', 
    roles: ['dept_admin'], 
    dept: 'Mathematics', 
    email: 'katherine@math.campus.one', 
    avatar: 'https://i.pravatar.cc/150?u=25', 
    reportsTo: '85f73074-b5e0-49c0-b2a2-b853cee7e4c9', 
    title: 'Head of Mathematics',
    phone: '+1 (555) 500-0001'
  },
  // Staff
  { 
    id: 'math-staff-001', 
    name: 'Dorothy Vaughan', 
    roles: ['staff'], 
    dept: 'Mathematics', 
    email: 'dorothy@math.campus.one', 
    avatar: 'https://i.pravatar.cc/150?u=26', 
    reportsTo: 'math-admin-001', 
    title: 'Department Secretary',
    phone: '+1 (555) 500-0002'
  },
  // Faculty
  { 
    id: 'math-fac-001', 
    name: 'Prof. John Nash', 
    roles: ['faculty'], 
    dept: 'Mathematics', 
    email: 'john@math.campus.one', 
    avatar: 'https://i.pravatar.cc/150?u=27', 
    reportsTo: 'math-admin-001', 
    title: 'Professor of Game Theory',
    phone: '+1 (555) 500-0003'
  },
  // Student
  { 
    id: 'math-stu-001', 
    name: 'Ada Lovelace Jr.', 
    roles: ['student'], 
    dept: 'Mathematics', 
    email: 'ada@student.campus.one', 
    avatar: 'https://i.pravatar.cc/150?u=28', 
    reportsTo: 'math-fac-001', 
    title: 'Mathematics Major',
    phone: '+1 (555) 500-0010'
  },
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
    // Find user by email first, then fall back to finding by role
    let user = USERS.find(u => u.email === email);
    if (!user) {
      user = USERS.find(u => u.roles.includes(role)) || USERS[0];
    }
    set({ currentUser: user, currentRole: role, isAuthenticated: true });
  },
  logout: () => set({ currentUser: null, currentRole: null, isAuthenticated: false }),
  switchRole: (role) => set({ currentRole: role }),
}));
