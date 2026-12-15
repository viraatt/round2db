import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './AuthContext';
import Navbar from './components/Navbar';
import ProtectedRoute from './components/ProtectedRoute';
import Browse from './pages/Browse';
import Home from './pages/Home';
import IncomingRequests from './pages/IncomingRequests';
import ItemDetail from './pages/ItemDetail';
import ItemForm from './pages/ItemForm';
import Login from './pages/Login';
import MyItems from './pages/MyItems';
import MyRequests from './pages/MyRequests';
import Onboarding from './pages/Onboarding';
import Register from './pages/Register';

// Render the app shell and all active routes.
function AppRoutes() {
  const { authError } = useAuth();

  return (
    <>
      <Navbar />
      {authError && <p className="mx-auto mt-4 max-w-6xl rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{authError}</p>}
      <Routes>
        <Route path="/register" element={<Register />} />
        <Route path="/login" element={<Login />} />
        <Route path="/onboarding" element={<ProtectedRoute><Onboarding /></ProtectedRoute>} />
        <Route path="/browse" element={<ProtectedRoute><Browse /></ProtectedRoute>} />
        <Route path="/my-items" element={<ProtectedRoute><MyItems /></ProtectedRoute>} />
        <Route path="/items/new" element={<ProtectedRoute><ItemForm /></ProtectedRoute>} />
        <Route path="/items/:id" element={<ProtectedRoute><ItemDetail /></ProtectedRoute>} />
        <Route path="/items/:id/edit" element={<ProtectedRoute><ItemForm /></ProtectedRoute>} />
        <Route path="/requests/incoming" element={<ProtectedRoute><IncomingRequests /></ProtectedRoute>} />
        <Route path="/requests/outgoing" element={<ProtectedRoute><MyRequests /></ProtectedRoute>} />
        <Route path="/" element={<ProtectedRoute><Home /></ProtectedRoute>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
}

// Install router and auth providers around the application shell.
export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}
