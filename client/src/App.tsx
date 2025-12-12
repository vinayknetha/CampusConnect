import { Switch, Route } from "wouter";
import { QueryClientProvider } from "@tanstack/react-query";
import { queryClient } from "./lib/queryClient";
import { Toaster } from "@/components/ui/toaster";
import Login from "@/pages/Login";
import Dashboard from "@/pages/Dashboard";
import Attendance from "@/pages/Attendance";
import Emergency from "@/pages/Emergency";
import UsersPage from "@/pages/Users";
import Announcements from "@/pages/Announcements";
import Departments from "@/pages/Departments";
import DepartmentHierarchy from "@/pages/DepartmentHierarchy";
import Surveys from "@/pages/Surveys";
import Courses from "@/pages/Courses";
import CourseDetail from "@/pages/CourseDetail";
import Settings from "@/pages/Settings";
import Calendar from "@/pages/Calendar";
import Profile from "@/pages/Profile";
import Notifications from "@/pages/Notifications";
import NotFound from "@/pages/not-found";
import { Layout } from "@/components/layout/Layout";

function Router() {
  return (
    <Switch>
      <Route path="/login" component={Login} />
      
      {/* Protected Routes */}
      <Route path="/dashboard">
        <Layout><Dashboard /></Layout>
      </Route>
      <Route path="/attendance">
        <Layout><Attendance /></Layout>
      </Route>
      <Route path="/emergency">
        <Layout><Emergency /></Layout>
      </Route>
      <Route path="/users">
        <Layout><UsersPage /></Layout>
      </Route>
      <Route path="/courses">
        <Layout><Courses /></Layout>
      </Route>
      <Route path="/courses/:id">
        <Layout><CourseDetail /></Layout>
      </Route>
      <Route path="/announcements">
        <Layout><Announcements /></Layout>
      </Route>
      <Route path="/departments">
        <Layout><Departments /></Layout>
      </Route>
      <Route path="/departments/:id/hierarchy">
        <Layout><DepartmentHierarchy /></Layout>
      </Route>
      <Route path="/surveys">
        <Layout><Surveys /></Layout>
      </Route>
      <Route path="/settings">
        <Layout><Settings /></Layout>
      </Route>
      <Route path="/calendar">
        <Layout><Calendar /></Layout>
      </Route>
      <Route path="/profile">
        <Layout><Profile /></Layout>
      </Route>
      <Route path="/notifications">
        <Layout><Notifications /></Layout>
      </Route>

      {/* Default Redirect */}
      <Route path="/">
        {(params) => <Login />}
      </Route>

      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <Router />
      <Toaster />
    </QueryClientProvider>
  );
}

export default App;
