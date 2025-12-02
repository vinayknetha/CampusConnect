import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertAnnouncementSchema } from "@shared/schema";
import { z } from "zod";

const ALLOWED_ANNOUNCEMENT_ROLES = ['super_admin', 'dept_admin', 'faculty'];

const createAnnouncementInputSchema = z.object({
  announcement: z.object({
    title: z.string().min(1),
    content: z.string().min(1),
    severity: z.enum(['info', 'urgent', 'emergency', 'action_required']),
    createdBy: z.string(),
    isActive: z.boolean().optional(),
    expiresAt: z.string().nullable().optional(),
  }),
  targets: z.array(z.object({
    targetType: z.enum(['all', 'role', 'department', 'course', 'user']),
    targetRole: z.string().nullable().optional(),
    targetDepartmentId: z.string().nullable().optional(),
    targetCourseId: z.string().nullable().optional(),
    targetUserId: z.string().nullable().optional(),
  })),
});

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  // Announcements API Routes
  
  // Get announcements (scoped to user or all for admins)
  app.get("/api/announcements", async (req, res) => {
    try {
      const { severity, all, userId, userRoles, userDept } = req.query;
      
      // If requesting for a specific user, filter by their permissions
      if (userId && userRoles) {
        const roles = typeof userRoles === 'string' ? userRoles.split(',') : [];
        const dept = typeof userDept === 'string' ? userDept : undefined;
        const announcements = await storage.getAnnouncementsForUser(
          userId as string, 
          roles,
          dept
        );
        return res.json(announcements);
      }
      
      if (severity && typeof severity === 'string') {
        const announcements = await storage.getAnnouncementsBySeverity(severity);
        return res.json(announcements);
      }
      
      if (all === 'true') {
        const announcements = await storage.getAllAnnouncements();
        return res.json(announcements);
      }
      
      const announcements = await storage.getActiveAnnouncements();
      res.json(announcements);
    } catch (error) {
      console.error("Error fetching announcements:", error);
      res.status(500).json({ error: "Failed to fetch announcements" });
    }
  });

  // Create a new announcement with targets
  app.post("/api/announcements", async (req, res) => {
    try {
      const validatedData = createAnnouncementInputSchema.parse(req.body);
      
      // If no targets specified, default to 'all'
      const targets = validatedData.targets.length > 0 
        ? validatedData.targets 
        : [{ targetType: 'all' as const }];
      
      const announcement = await storage.createAnnouncementWithTargets({
        announcement: {
          ...validatedData.announcement,
          expiresAt: validatedData.announcement.expiresAt 
            ? new Date(validatedData.announcement.expiresAt) 
            : null,
        },
        targets,
      });
      res.status(201).json(announcement);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: "Invalid announcement data", details: error.errors });
      }
      console.error("Error creating announcement:", error);
      res.status(500).json({ error: "Failed to create announcement" });
    }
  });

  // Update an announcement
  app.patch("/api/announcements/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const updates = req.body;
      const announcement = await storage.updateAnnouncement(id, updates);
      
      if (!announcement) {
        return res.status(404).json({ error: "Announcement not found" });
      }
      
      res.json(announcement);
    } catch (error) {
      console.error("Error updating announcement:", error);
      res.status(500).json({ error: "Failed to update announcement" });
    }
  });

  // Delete (soft delete) an announcement
  app.delete("/api/announcements/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const success = await storage.deleteAnnouncement(id);
      
      if (!success) {
        return res.status(404).json({ error: "Announcement not found" });
      }
      
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting announcement:", error);
      res.status(500).json({ error: "Failed to delete announcement" });
    }
  });

  // Users API Routes
  app.get("/api/users", async (req, res) => {
    try {
      const { role } = req.query;
      if (role && typeof role === 'string') {
        const users = await storage.getUsersByRole(role);
        return res.json(users);
      }
      const users = await storage.getAllUsers();
      res.json(users);
    } catch (error) {
      console.error("Error fetching users:", error);
      res.status(500).json({ error: "Failed to fetch users" });
    }
  });

  app.get("/api/users/:id", async (req, res) => {
    try {
      const user = await storage.getUser(req.params.id);
      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }
      res.json(user);
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ error: "Failed to fetch user" });
    }
  });

  // Departments API Routes
  app.get("/api/departments", async (req, res) => {
    try {
      const departments = await storage.getAllDepartments();
      res.json(departments);
    } catch (error) {
      console.error("Error fetching departments:", error);
      res.status(500).json({ error: "Failed to fetch departments" });
    }
  });

  app.post("/api/departments", async (req, res) => {
    try {
      const department = await storage.createDepartment(req.body);
      res.status(201).json(department);
    } catch (error) {
      console.error("Error creating department:", error);
      res.status(500).json({ error: "Failed to create department" });
    }
  });

  app.patch("/api/departments/:id", async (req, res) => {
    try {
      const department = await storage.updateDepartment(req.params.id, req.body);
      if (!department) {
        return res.status(404).json({ error: "Department not found" });
      }
      res.json(department);
    } catch (error) {
      console.error("Error updating department:", error);
      res.status(500).json({ error: "Failed to update department" });
    }
  });

  // Create user
  app.post("/api/users", async (req, res) => {
    try {
      const user = await storage.createUser(req.body);
      res.status(201).json(user);
    } catch (error) {
      console.error("Error creating user:", error);
      res.status(500).json({ error: "Failed to create user" });
    }
  });

  // Update user
  app.patch("/api/users/:id", async (req, res) => {
    try {
      const user = await storage.updateUser(req.params.id, req.body);
      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }
      res.json(user);
    } catch (error) {
      console.error("Error updating user:", error);
      res.status(500).json({ error: "Failed to update user" });
    }
  });

  // Courses API Routes
  app.get("/api/courses", async (req, res) => {
    try {
      const { facultyId } = req.query;
      if (facultyId && typeof facultyId === 'string') {
        const courses = await storage.getCoursesByFaculty(facultyId);
        return res.json(courses);
      }
      const courses = await storage.getAllCourses();
      res.json(courses);
    } catch (error) {
      console.error("Error fetching courses:", error);
      res.status(500).json({ error: "Failed to fetch courses" });
    }
  });

  // Emergency Alerts API Routes
  app.get("/api/alerts", async (req, res) => {
    try {
      const { active } = req.query;
      if (active === 'true') {
        const alerts = await storage.getActiveAlerts();
        return res.json(alerts);
      }
      const alerts = await storage.getAllAlerts();
      res.json(alerts);
    } catch (error) {
      console.error("Error fetching alerts:", error);
      res.status(500).json({ error: "Failed to fetch alerts" });
    }
  });

  app.post("/api/alerts", async (req, res) => {
    try {
      const alert = await storage.createAlert(req.body);
      res.status(201).json(alert);
    } catch (error) {
      console.error("Error creating alert:", error);
      res.status(500).json({ error: "Failed to create alert" });
    }
  });

  app.patch("/api/alerts/:id/resolve", async (req, res) => {
    try {
      const alert = await storage.resolveAlert(req.params.id);
      if (!alert) {
        return res.status(404).json({ error: "Alert not found" });
      }
      res.json(alert);
    } catch (error) {
      console.error("Error resolving alert:", error);
      res.status(500).json({ error: "Failed to resolve alert" });
    }
  });

  return httpServer;
}
