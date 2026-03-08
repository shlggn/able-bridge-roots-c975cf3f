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
import Discover from "./pages/Discover";
import SavedMentors from "./pages/SavedMentors";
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
            <Route path="/onboarding" element={<RequireAuth><Onboarding /></RequireAuth>} />
            <Route path="/mentor/profile/edit" element={<RequireAuth><MentorProfileEdit /></RequireAuth>} />
            <Route path="/mentor/services" element={<RequireAuth><MentorServices /></RequireAuth>} />
            <Route path="/mentor/services/new" element={<RequireAuth><ServiceForm /></RequireAuth>} />
            <Route path="/mentor/services/:id/edit" element={<RequireAuth><ServiceForm /></RequireAuth>} />
            <Route path="/mentor/:username" element={<MentorProfilePage />} />
            <Route path="/discover" element={<RequireAuth><Discover /></RequireAuth>} />
            <Route path="/discover/saved" element={<RequireAuth><SavedMentors /></RequireAuth>} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
