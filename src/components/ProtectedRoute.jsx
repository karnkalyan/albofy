import React from 'react';
import { Navigate } from 'react-router-dom';

export default function ProtectedRoute({ children, allowedRoles }) {
  const authData = localStorage.getItem('photobook_auth');
  
  if (!authData) {
    return <Navigate to="/admin/login" replace />;
  }

  try {
    const auth = JSON.parse(authData);
    
    if (!allowedRoles.includes(auth.role)) {
      // If role not allowed, redirect to relevant landing page
      if (auth.role === 'admin') {
        return <Navigate to="/admin/dashboard" replace />;
      } else if (auth.role === 'vendor') {
        return <Navigate to="/vendor/dashboard" replace />;
      }
      return <Navigate to="/" replace />;
    }
    
    return children;
  } catch (error) {
    localStorage.removeItem('photobook_auth');
    return <Navigate to="/admin/login" replace />;
  }
}
