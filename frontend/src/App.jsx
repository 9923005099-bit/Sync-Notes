import { Navigate, Route, Routes } from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';
import ProtectedRoute from './components/auth/ProtectedRoute.jsx';

import LoginPage from './pages/auth/LoginPage.jsx';
import SignupPage from './pages/auth/SignupPage.jsx';
import ForgotPasswordPage from './pages/auth/ForgotPasswordPage.jsx';

import AppLayout from './pages/app/AppLayout.jsx';
import DashboardPage from './pages/app/DashboardPage.jsx';
import TasksPage from './pages/app/TasksPage.jsx';
import ChatbotPage from './pages/app/ChatbotPage.jsx';
import ProfilePage from './pages/app/ProfilePage.jsx';
import AiNoteTakerPage from './pages/app/AiNoteTakerPage.jsx';

export default function App() {
  return (
    <AnimatePresence mode="wait">
      <Routes>
        <Route path="/" element={<Navigate to="/app" replace />} />

        <Route path="/login" element={<LoginPage />} />
        <Route path="/signup" element={<SignupPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />

        <Route element={<ProtectedRoute />}>
          <Route path="/app" element={<AppLayout />}>
            <Route index element={<DashboardPage />} />
            <Route path="meetings/*" element={<Navigate to="/app" replace />} />
            <Route path="ai-notetaker" element={<AiNoteTakerPage />} />
            <Route path="tasks" element={<TasksPage />} />
            <Route path="chatbot" element={<ChatbotPage />} />
            <Route path="profile" element={<ProfilePage />} />
          </Route>
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AnimatePresence>
  );
}
