import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { ThemeProvider } from './context/ThemeContext';
import LandingPage from './pages/LandingPage';
import AlbumPage from './pages/AlbumPage';
import AdminLogin from './pages/AdminLogin';
import AdminDashboard from './pages/AdminDashboard';
import VendorDashboard from './pages/VendorDashboard';
import VendorPublicPage from './pages/VendorPublicPage';
import ProtectedRoute from './components/ProtectedRoute';

function App() {
  return (
    <ThemeProvider>
      <Router>
        <Routes>
          {/* Customer Access Portal */}
          <Route path="/" element={<LandingPage />} />
          
          {/* Dynamic Vendor-themed Photobook */}
          <Route path="/album/:pincode" element={<AlbumPage />} />
          
          {/* Super Admin & Vendor Shared Login */}
          <Route path="/admin/login" element={<AdminLogin />} />
          
          {/* Super Admin Command Center */}
          <Route 
            path="/admin/dashboard" 
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <AdminDashboard />
              </ProtectedRoute>
            } 
          />
          
          {/* Custom Vendor Portal (static route before dynamic) */}
          <Route 
            path="/vendor/dashboard" 
            element={
              <ProtectedRoute allowedRoles={['vendor']}>
                <VendorDashboard />
              </ProtectedRoute>
            } 
          />

          {/* Public Vendor Details Page */}
          <Route path="/vendor/:vendorId" element={<VendorPublicPage />} />
        </Routes>
      </Router>
    </ThemeProvider>
  );
}

export default App;
