import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useEffect } from "react";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import { useSettings } from "@/components/public/page-shell";

import HomePage from "@/pages/public/home";
import ClassDetailPage from "@/pages/public/class-detail";
import RegisterPage from "@/pages/public/register";
import SuccessPage from "@/pages/public/success";
import WaitlistPage from "@/pages/public/waitlist";
import NoticePage from "@/pages/public/notice";

import { AdminShell } from "@/components/admin/admin-shell";
import { RequireAdmin } from "@/components/admin/require-admin";
import { RequireStudent } from "@/components/student/require-student";
import { StudentShell } from "@/components/student/student-shell";
import StudentDashboardPage from "@/pages/student/dashboard";
import AdminLoginPage from "@/pages/admin/login";
import AdminDashboardPage from "@/pages/admin/dashboard";
import AdminClassesPage from "@/pages/admin/classes/list";
import NewAdminClassPage from "@/pages/admin/classes/new";
import EditAdminClassPage from "@/pages/admin/classes/edit";
import ClassEnrollmentsPage from "@/pages/admin/classes/enrollments";
import EnrollmentDetailPage from "@/pages/admin/classes/enrollment-detail";
import ClassNotificationPage from "@/pages/admin/classes/notification";
import AdminEnrollmentsIndexPage from "@/pages/admin/enrollments-all";
import AdminLogsPage from "@/pages/admin/logs";
import AdminNotificationsPage from "@/pages/admin/notifications";
import AdminQrcodesPage from "@/pages/admin/qrcodes";
import AccountsPage from "@/pages/admin/accounts";
import AdminSettingsPage from "@/pages/admin/settings";
import ApplyPage from "@/pages/public/apply";
import ApplySuccessPage from "@/pages/public/apply-success";
import GroupRegisterPage from "@/pages/public/group-register";
import GroupEnrollSuccessPage from "@/pages/public/group-enroll-success";
import AdminTrainingRequestsPage from "@/pages/admin/training-requests/list";
import AdminTrainingRequestDetailPage from "@/pages/admin/training-requests/detail";

const queryClient = new QueryClient();

function SiteMetaSync() {
  const { data } = useSettings();
  const siteName = data?.settings?.siteName;
  const logoUrl = data?.settings?.logoUrl;

  useEffect(() => {
    if (siteName) document.title = siteName;
  }, [siteName]);

  useEffect(() => {
    if (!logoUrl) return;
    let link = document.querySelector<HTMLLinkElement>("link[rel~='icon']");
    if (!link) {
      link = document.createElement("link");
      link.rel = "icon";
      document.head.appendChild(link);
    }
    link.href = logoUrl;
  }, [logoUrl]);

  return null;
}

function AdminRoute({ children }: { children: React.ReactNode }) {
  return (
    <RequireAdmin>
      <AdminShell>{children}</AdminShell>
    </RequireAdmin>
  );
}

function StudentRoute({ children }: { children: React.ReactNode }) {
  return (
    <RequireStudent>
      <StudentShell>{children}</StudentShell>
    </RequireStudent>
  );
}

function Router() {
  return (
    <Switch>
      <Route path="/" component={HomePage} />
      <Route path="/classes/:id" component={ClassDetailPage} />
      <Route path="/classes/:id/register" component={RegisterPage} />
      <Route path="/enrollments/:id/success" component={SuccessPage} />
      <Route path="/enrollments/:id/waitlist" component={WaitlistPage} />
      <Route path="/notice/:token" component={NoticePage} />
      <Route path="/apply" component={ApplyPage} />
      <Route path="/apply/success" component={ApplySuccessPage} />
      <Route path="/classes/:id/group-register" component={GroupRegisterPage} />
      <Route path="/group-enrollments/:id/success" component={GroupEnrollSuccessPage} />

      <Route path="/login" component={AdminLoginPage} />
      <Route path="/student">
        <StudentRoute>
          <StudentDashboardPage />
        </StudentRoute>
      </Route>

      <Route path="/admin/login" component={AdminLoginPage} />
      <Route path="/admin">
        <AdminRoute>
          <AdminDashboardPage />
        </AdminRoute>
      </Route>
      <Route path="/admin/classes">
        <AdminRoute>
          <AdminClassesPage />
        </AdminRoute>
      </Route>
      <Route path="/admin/classes/new">
        <AdminRoute>
          <NewAdminClassPage />
        </AdminRoute>
      </Route>
      <Route path="/admin/classes/:id/edit">
        <AdminRoute>
          <EditAdminClassPage />
        </AdminRoute>
      </Route>
      <Route path="/admin/classes/:id/enrollments">
        <AdminRoute>
          <ClassEnrollmentsPage />
        </AdminRoute>
      </Route>
      <Route path="/admin/classes/:id/enrollments/:enrollmentId">
        <AdminRoute>
          <EnrollmentDetailPage />
        </AdminRoute>
      </Route>
      <Route path="/admin/classes/:id/notification">
        <AdminRoute>
          <ClassNotificationPage />
        </AdminRoute>
      </Route>
      <Route path="/admin/enrollments">
        <AdminRoute>
          <AdminEnrollmentsIndexPage />
        </AdminRoute>
      </Route>
      <Route path="/admin/logs">
        <AdminRoute>
          <AdminLogsPage />
        </AdminRoute>
      </Route>
      <Route path="/admin/notifications">
        <AdminRoute>
          <AdminNotificationsPage />
        </AdminRoute>
      </Route>
      <Route path="/admin/qrcodes">
        <AdminRoute>
          <AdminQrcodesPage />
        </AdminRoute>
      </Route>
      <Route path="/admin/accounts">
        <AdminRoute>
          <AccountsPage />
        </AdminRoute>
      </Route>
      <Route path="/admin/settings">
        <AdminRoute>
          <AdminSettingsPage />
        </AdminRoute>
      </Route>
      <Route path="/admin/training-requests">
        <AdminRoute>
          <AdminTrainingRequestsPage />
        </AdminRoute>
      </Route>
      <Route path="/admin/training-requests/:id">
        <AdminRoute>
          <AdminTrainingRequestDetailPage />
        </AdminRoute>
      </Route>

      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <SiteMetaSync />
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <Router />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
