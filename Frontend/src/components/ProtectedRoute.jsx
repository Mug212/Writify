import { Navigate } from 'react-router-dom';
import { useAppStore } from '../store/appStore';

export default function ProtectedRoute({ children }) {
  const { user } = useAppStore();

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return children;
}
