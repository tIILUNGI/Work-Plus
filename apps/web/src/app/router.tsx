import { createBrowserRouter, Navigate } from "react-router-dom";
import { LandingPage } from "../pages/LandingPage";
import { LoginPage } from "../pages/LoginPage";
import { PersonalRegisterPage } from "../pages/PersonalRegisterPage";
import { BusinessRegisterPage } from "../pages/BusinessRegisterPage";
import { ForgotPasswordPage } from "../pages/ForgotPasswordPage";
import { AcceptInvitePage } from "../pages/AcceptInvitePage";
import { AppShell } from "../layouts/AppShell";
import { DashboardPage } from "../pages/DashboardPage";
import { ProjectsPage } from "../pages/ProjectsPage";
import { ProjectBoardPage } from "../pages/ProjectBoardPage";
import { MyTasksPage } from "../pages/MyTasksPage";
import { CalendarPage } from "../pages/CalendarPage";
import { MembersPage } from "../pages/MembersPage";
import { CompanyPage } from "../pages/CompanyPage";
import { CompanySetupPage } from "../pages/CompanySetupPage";
import { CommunicationPage } from "../pages/CommunicationPage";
import { ChatPage } from "../pages/ChatPage";
import { NotificationsPage } from "../pages/NotificationsPage";
import { SettingsPage } from "../pages/SettingsPage";
import { ReportsPage } from "../pages/ReportsPage";
import { AiPage } from "../pages/AiPage";
import { NotesPage } from "../pages/NotesPage";
import { MeetingsPage } from "../pages/MeetingsPage";
import { MeetingRoomPage } from "../pages/MeetingRoomPage";
import { NotFoundPage } from "../pages/NotFoundPage";
import { RequireAccess } from "../components/RequireAccess";

export const router = createBrowserRouter([
  { path: "/", element: <LandingPage /> },
  { path: "/login", element: <LoginPage /> },
  { path: "/register", element: <PersonalRegisterPage /> },
  { path: "/register/business", element: <BusinessRegisterPage /> },
  { path: "/forgot-password", element: <ForgotPasswordPage /> },
  { path: "/accept-invite", element: <AcceptInvitePage /> },
  { path: "/meet/:code", element: <MeetingRoomPage /> },
  {
    path: "/app",
    element: <AppShell />,
    children: [
      { index: true, element: <Navigate to="/app/dashboard" replace /> },
      { path: "dashboard", element: <DashboardPage /> },
      { path: "projects", element: <ProjectsPage /> },
      { path: "projects/:projectId", element: <ProjectBoardPage /> },
      { path: "my-tasks", element: <MyTasksPage /> },
      { path: "calendar", element: <CalendarPage /> },
      { path: "members", element: <RequireAccess allow="members"><MembersPage /></RequireAccess> },
      { path: "company", element: <RequireAccess allow="company"><CompanyPage /></RequireAccess> },
      { path: "company/setup", element: <RequireAccess allow="companySetup"><CompanySetupPage /></RequireAccess> },
      { path: "communication", element: <RequireAccess allow="communication"><CommunicationPage /></RequireAccess> },
      { path: "chat", element: <RequireAccess allow="chat"><ChatPage /></RequireAccess> },
      { path: "notifications", element: <NotificationsPage /> },
      { path: "notes", element: <NotesPage /> },
      { path: "meetings", element: <MeetingsPage /> },
      { path: "meetings/:code", element: <MeetingRoomPage /> },
      { path: "reports", element: <RequireAccess allow="reports"><ReportsPage /></RequireAccess> },
      { path: "ai", element: <AiPage /> },
      { path: "settings", element: <SettingsPage /> },
    ],
  },
  { path: "*", element: <NotFoundPage /> },
]);
