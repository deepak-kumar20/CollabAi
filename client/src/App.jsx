import { Routes, Route } from 'react-router-dom';

import { useHydrateAuth } from '@/hooks/useAuth';
import ProtectedRoute, { PublicOnlyRoute } from '@/components/ProtectedRoute';

import AuthLayout from '@/layouts/AuthLayout';
import DashboardLayout from '@/layouts/DashboardLayout';

import Landing from '@/pages/Landing';
import Login from '@/pages/auth/Login';
import Register from '@/pages/auth/Register';
import Dashboard from '@/pages/Dashboard';
import Workspaces from '@/pages/Workspaces';
import WorkspaceDetail from '@/pages/WorkspaceDetail';
import Documents from '@/pages/Documents';
import DocumentEditor from '@/pages/DocumentEditor';
import Chat from '@/pages/Chat';
import AIAssistant from '@/pages/AIAssistant';
import ComingSoon from '@/pages/ComingSoon';
import NotFound from '@/pages/NotFound';

export default function App() {
  useHydrateAuth();

  return (
    <Routes>
      <Route path="/" element={<Landing />} />

      <Route element={<PublicOnlyRoute><AuthLayout /></PublicOnlyRoute>}>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
      </Route>

      {/* Editor page lives outside the dashboard chrome for a focused writing surface */}
      <Route
        path="/documents/:id"
        element={
          <ProtectedRoute>
            <DocumentEditor />
          </ProtectedRoute>
        }
      />

      <Route element={<ProtectedRoute><DashboardLayout /></ProtectedRoute>}>
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/workspaces" element={<Workspaces />} />
        <Route path="/workspaces/:workspaceId" element={<WorkspaceDetail />} />
        <Route path="/documents" element={<Documents />} />
        <Route path="/chat" element={<Chat />} />
        <Route path="/ai" element={<AIAssistant />} />
      </Route>

      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
