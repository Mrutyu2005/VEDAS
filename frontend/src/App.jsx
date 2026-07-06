import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { NotificationProvider } from './context/NotificationContext';
import Layout from './components/Layout';
import ProtectedRoute from './components/ProtectedRoute';
import AdminRoute from './components/AdminRoute';

import Login from './pages/Login';
import Home from './pages/Home';
import Dashboard from './pages/Dashboard';
import LivePredict from './pages/LivePredict';
import BatchPredict from './pages/BatchPredict';
import History from './pages/History';
import Statistics from './pages/Statistics';
import CsvUpload from './pages/CsvUpload';
import ModelInfo from './pages/ModelInfo';
import AccessLogs from './pages/AccessLogs';
import Settings from './pages/Settings';
import Equipment from './pages/Equipment';
import Maintenance from './pages/Maintenance';
import Alerts from './pages/Alerts';
import Reports from './pages/Reports';

const App = () => {
  return (
    <AuthProvider>
      <NotificationProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<Login />} />
            
            <Route element={<ProtectedRoute><Layout /></ProtectedRoute>}>
              <Route path="/home" element={<Home />} />
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/predict" element={<LivePredict />} />
              <Route path="/predict/batch" element={<BatchPredict />} />
              <Route path="/history" element={<History />} />
              <Route path="/stats" element={<Statistics />} />
              
              {/* Admin Only Routes */}
              <Route path="/predict/csv" element={<AdminRoute><CsvUpload /></AdminRoute>} />
              <Route path="/model" element={<AdminRoute><ModelInfo /></AdminRoute>} />
              <Route path="/access-logs" element={<AdminRoute><AccessLogs /></AdminRoute>} />
              <Route path="/settings" element={<AdminRoute><Settings /></AdminRoute>} />
              
              {/* New Pages */}
              <Route path="/equipment" element={<Equipment />} />
              <Route path="/maintenance" element={<Maintenance />} />
              <Route path="/alerts" element={<Alerts />} />
              <Route path="/reports" element={<Reports />} />
            </Route>

            <Route path="/" element={<Navigate to="/home" replace />} />
            <Route path="*" element={<Navigate to="/home" replace />} />
          </Routes>
        </BrowserRouter>
      </NotificationProvider>
    </AuthProvider>
  );
};

export default App;
