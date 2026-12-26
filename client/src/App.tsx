import { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Footer } from './components/Footer';
import { Navbar } from './components/Navbar';
import { ProtectedRoute } from './components/ProtectedRoute';
import { useDocumentMeta } from './hooks/useDocumentMeta';
import { AccountPage } from './pages/AccountPage';
import { AnalysisPage } from './pages/AnalysisPage';
import { ForgotPasswordPage } from './pages/ForgotPasswordPage';
import { FriendsPage } from './pages/FriendsPage';
import { HomePage } from './pages/HomePage';
import { LeaderboardPage } from './pages/LeaderboardPage';
import { LoginPage } from './pages/LoginPage';
import { PlayComputerPage } from './pages/PlayComputerPage';
import { PlayLocalPage } from './pages/PlayLocalPage';
import { PlayOnlinePage } from './pages/PlayOnlinePage';
import { ProfilePage } from './pages/ProfilePage';
import { RegisterPage } from './pages/RegisterPage';
import { ResetPasswordPage } from './pages/ResetPasswordPage';
import { SpectatePage } from './pages/SpectatePage';
import { useAuthStore } from './store/useAuthStore';

function AppShell() {
  useDocumentMeta();

  return (
    <div
      className="flex min-h-screen flex-col"
      style={{ backgroundColor: 'var(--bg-page)', color: 'var(--text-primary)' }}
    >
      <Navbar />
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/play/local" element={<PlayLocalPage />} />
          <Route path="/play/computer" element={<PlayComputerPage />} />
          <Route path="/play/online" element={<PlayOnlinePage />} />
          <Route path="/play/online/:gameId" element={<PlayOnlinePage />} />
          <Route path="/spectate/:gameId" element={<SpectatePage />} />
          <Route path="/analysis" element={<AnalysisPage />} />
          <Route path="/leaderboard" element={<LeaderboardPage />} />
          <Route
            path="/friends"
            element={
              <ProtectedRoute>
                <FriendsPage />
              </ProtectedRoute>
            }
          />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/profile/:id" element={<ProfilePage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/reset-password" element={<ResetPasswordPage />} />
          <Route
            path="/account"
            element={
              <ProtectedRoute>
                <AccountPage />
              </ProtectedRoute>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      <Footer />
    </div>
  );
}

export default function App() {
  const bootstrap = useAuthStore((s) => s.bootstrap);

  useEffect(() => {
    void bootstrap();
  }, [bootstrap]);

  return (
    <BrowserRouter>
      <AppShell />
    </BrowserRouter>
  );
}
