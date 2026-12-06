import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { Toaster } from 'sonner';
import { ProtectedRoute } from './components/ProtectedRoute';
import { AuthProvider } from './contexts/AuthContext';
import Auth from './pages/Auth';
import Bootcamp from './pages/Bootcamp';
import Dashboard from './pages/Dashboard';
import NotFound from './pages/NotFound';
import Onboarding from './pages/Onboarding';
import Practice from './pages/Practice';
import Privacy from './pages/Privacy';
import Profile from './pages/Profile';
import Progress from './pages/Progress';
import ResetPassword from './pages/ResetPassword';
import Splash from './pages/Splash';
import Terms from './pages/Terms';
import Topics from './pages/Topics';

export function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Toaster
          position="top-center"
          toastOptions={{
            classNames: {
              toast: 'bg-card text-foreground border border-border shadow-soft',
              success: 'bg-success text-success-foreground border-success',
              info: 'bg-info text-info-foreground border-info',
              error:
                'bg-destructive text-destructive-foreground border-destructive',
            },
          }}
        />
        <Routes>
          <Route path="/" element={<Splash />} />
          <Route path="/onboarding" element={<Onboarding />} />
          <Route path="/auth" element={<Auth />} />
          <Route path="/reset-password" element={<ResetPassword />} />
          <Route path="/privacy" element={<Privacy />} />
          <Route path="/terms" element={<Terms />} />

          <Route element={<ProtectedRoute />}>
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/topics" element={<Topics />} />
            <Route path="/bootcamp" element={<Bootcamp />} />
            <Route path="/practice" element={<Practice />} />
            <Route path="/progress" element={<Progress />} />
            <Route path="/profile" element={<Profile />} />
          </Route>

          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
