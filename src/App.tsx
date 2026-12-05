import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { Toaster } from 'sonner';
import Auth from './pages/Auth';
import Bootcamp from './pages/Bootcamp';
import Dashboard from './pages/Dashboard';
import NotFound from './pages/NotFound';
import Onboarding from './pages/Onboarding';
import Practice from './pages/Practice';
import Profile from './pages/Profile';
import Progress from './pages/Progress';
import Splash from './pages/Splash';
import Topics from './pages/Topics';

export function App() {
  return (
    <BrowserRouter>
      <Toaster
        position="top-center"
        toastOptions={{
          classNames: {
            toast: 'bg-card text-foreground border border-border shadow-soft',
            success: 'bg-success text-success-foreground border-success',
            info: 'bg-info text-info-foreground border-info',
            error: 'bg-destructive text-destructive-foreground border-destructive',
          },
        }}
      />
      <Routes>
        <Route path="/" element={<Splash />} />
        <Route path="/onboarding" element={<Onboarding />} />
        <Route path="/auth" element={<Auth />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/topics" element={<Topics />} />
        <Route path="/bootcamp" element={<Bootcamp />} />
        <Route path="/practice" element={<Practice />} />
        <Route path="/progress" element={<Progress />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
