import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider, RequireAuth, RedirectIfAuth } from "@/contexts/AuthContext";
import { AccessibilityWidget } from "@/components/AccessibilityWidget";
import Index from "./pages/Index";
import DesignSystem from "./pages/DesignSystem";
import Register from "./pages/Register";
import Login from "./pages/Login";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";
import VerifyEmail from "./pages/VerifyEmail";
import Onboarding from "./pages/Onboarding";
import MentorProfileEdit from "./pages/MentorProfileEdit";
import MentorProfilePage from "./pages/MentorProfile";
import MentorServices from "./pages/MentorServices";
import ServiceForm from "./pages/ServiceForm";
import MentorAvailability from "./pages/MentorAvailability";
import MentorSchedule from "./pages/MentorSchedule";
import MentorPayouts from "./pages/MentorPayouts";
import MentorAnalytics from "./pages/MentorAnalytics";
import MentorDiscounts from "./pages/MentorDiscounts";
import MentorDashboard from "./pages/MentorDashboard";
import MentorMentees from "./pages/MentorMentees";
import Discover from "./pages/Discover";
import SavedMentors from "./pages/SavedMentors";
import Sessions from "./pages/Sessions";
import SessionNotes from "./pages/SessionNotes";
import Billing from "./pages/Billing";
import BookingSuccess from "./pages/BookingSuccess";
import BookingCancelled from "./pages/BookingCancelled";
import Messages from "./pages/Messages";
import VideoRoom from "./pages/VideoRoom";
import ReviewSession from "./pages/ReviewSession";
import Notifications from "./pages/Notifications";
import Accessibility from "./pages/Accessibility";
import Privacy from "./pages/Privacy";
import Terms from "./pages/Terms";
import Goals from "./pages/Goals";
import GoalDetail from "./pages/GoalDetail";
import GoalCheckin from "./pages/GoalCheckin";
import ProgressPage from "./pages/Progress";
import { AdminLayout } from "./components/admin/AdminLayout";
import AdminDashboard from "./pages/admin/AdminDashboard";
import AdminUsers from "./pages/admin/AdminUsers";
import AdminMentors from "./pages/admin/AdminMentors";
import AdminSessions from "./pages/admin/AdminSessions";
import AdminTransactions from "./pages/admin/AdminTransactions";
import AdminModeration from "./pages/admin/AdminModeration";
import AdminSettings from "./pages/admin/AdminSettings";
import AdminAuditLog from "./pages/admin/AdminAuditLog";
import AdminAnnouncements from "./pages/admin/AdminAnnouncements";
import AdminRefunds from "./pages/admin/AdminRefunds";
import AdminReviews from "./pages/admin/AdminReviews";
import AdminServices from "./pages/admin/AdminServices";
import Forbidden from "./pages/Forbidden";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <AuthProvider>
          <AccessibilityWidget />
          <Routes>
            <Route path="/" element={<Index />} />
            <Route path="/design-system" element={<DesignSystem />} />
            <Route path="/register" element={<RedirectIfAuth><Register /></RedirectIfAuth>} />
            <Route path="/login" element={<RedirectIfAuth><Login /></RedirectIfAuth>} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/reset-password" element={<ResetPassword />} />
            <Route path="/verify-email" element={<VerifyEmail />} />
            <Route path="/accessibility" element={<Accessibility />} />
            <Route path="/privacy" element={<Privacy />} />
            <Route path="/terms" element={<Terms />} />
            <Route path="/onboarding" element={<RequireAuth><Onboarding /></RequireAuth>} />
            <Route path="/mentor/profile/edit" element={<RequireAuth><MentorProfileEdit /></RequireAuth>} />
            <Route path="/mentor/services" element={<RequireAuth><MentorServices /></RequireAuth>} />
            <Route path="/mentor/services/new" element={<RequireAuth><ServiceForm /></RequireAuth>} />
            <Route path="/mentor/services/:id/edit" element={<RequireAuth><ServiceForm /></RequireAuth>} />
            <Route path="/mentor/availability" element={<RequireAuth><MentorAvailability /></RequireAuth>} />
            <Route path="/mentor/schedule" element={<RequireAuth><MentorSchedule /></RequireAuth>} />
            <Route path="/mentor/payouts" element={<RequireAuth><MentorPayouts /></RequireAuth>} />
            <Route path="/mentor/analytics" element={<RequireAuth><MentorAnalytics /></RequireAuth>} />
            <Route path="/mentor/discounts" element={<RequireAuth><MentorDiscounts /></RequireAuth>} />
            <Route path="/mentor/dashboard" element={<RequireAuth><MentorDashboard /></RequireAuth>} />
            <Route path="/mentor/mentees" element={<RequireAuth><MentorMentees /></RequireAuth>} />
            <Route path="/mentor/:username" element={<MentorProfilePage />} />
            <Route path="/discover" element={<RequireAuth><Discover /></RequireAuth>} />
            <Route path="/discover/saved" element={<RequireAuth><SavedMentors /></RequireAuth>} />
            <Route path="/sessions" element={<RequireAuth><Sessions /></RequireAuth>} />
            <Route path="/sessions/:bookingId/notes" element={<RequireAuth><SessionNotes /></RequireAuth>} />
            <Route path="/billing" element={<RequireAuth><Billing /></RequireAuth>} />
            <Route path="/booking/success" element={<RequireAuth><BookingSuccess /></RequireAuth>} />
            <Route path="/booking/cancelled" element={<BookingCancelled />} />
            <Route path="/messages" element={<RequireAuth><Messages /></RequireAuth>} />
            <Route path="/session/:bookingId/room" element={<RequireAuth><VideoRoom /></RequireAuth>} />
            <Route path="/sessions/:bookingId/review" element={<RequireAuth><ReviewSession /></RequireAuth>} />
            <Route path="/notifications" element={<RequireAuth><Notifications /></RequireAuth>} />
            <Route path="/goals" element={<RequireAuth><Goals /></RequireAuth>} />
            <Route path="/goals/:goalId" element={<RequireAuth><GoalDetail /></RequireAuth>} />
            <Route path="/goals/checkin" element={<GoalCheckin />} />
            <Route path="/progress" element={<RequireAuth><ProgressPage /></RequireAuth>} />
            {/* Admin routes — completely isolated layout */}
            <Route path="/admin/*" element={<AdminLayout />}>
              <Route index element={<AdminDashboard />} />
              <Route path="users" element={<AdminUsers />} />
              <Route path="mentors" element={<AdminMentors />} />
              <Route path="sessions" element={<AdminSessions />} />
              <Route path="transactions" element={<AdminTransactions />} />
              <Route path="refunds" element={<AdminRefunds />} />
              <Route path="reviews" element={<AdminReviews />} />
              <Route path="services" element={<AdminServices />} />
              <Route path="moderation" element={<AdminModeration />} />
              <Route path="settings" element={<AdminSettings />} />
              <Route path="audit-log" element={<AdminAuditLog />} />
              <Route path="announcements" element={<AdminAnnouncements />} />
            </Route>
            <Route path="/403" element={<Forbidden />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
