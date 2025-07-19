import React, { useEffect, useState } from 'react';
import { Routes, Route, Outlet, Navigate, Link, useNavigate } from 'react-router-dom';
import { AppBar, Toolbar, Typography, Container, Box, Button, IconButton } from '@mui/material';
import Home from './pages/Home';
import Cashier from './pages/Cashier';
import CardView from './pages/CardView';
import Login from './pages/Login';
import axios from 'axios';
import Commissions from './pages/Commissions';
import KeyboardArrowUpIcon from '@mui/icons-material/KeyboardArrowUp';
import KeyboardArrowDownIcon from '@mui/icons-material/KeyboardArrowDown';

const API_URL = import.meta.env.VITE_API_URL || 'https://cho-bingo-api.onrender.com/api';

function Navbar({ visible, onToggle }) {
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem('user'));
  const [branchName, setBranchName] = useState('');

  useEffect(() => {
    const fetchBranch = async () => {
      if (user && user.branch) {
        try {
          const token = localStorage.getItem('token');
          const res = await axios.get(`${API_URL}/branches/${user.branch}`, {
            headers: { Authorization: `Bearer ${token}` },
          });
          setBranchName(res.data.name);
        } catch {
          setBranchName('');
        }
      }
    };
    fetchBranch();
  }, [user]);

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/login');
  };
  if (!visible) return null;
  return (
    <AppBar position="static">
      <Toolbar>
        <img src="/logo.png" alt="Logo" style={{ height: 40, marginRight: 16 }} />
        <Typography variant="h6" sx={{ flexGrow: 1 }}>
          Chombe Bingo
        </Typography>
        <Button color="inherit" component={Link} to="/home">Home</Button>
        {/* <Button color="inherit" component={Link} to="/cashier">Cashier</Button> */}
        <Button color="inherit" component={Link} to="/commissions">Commissions</Button>
        {user && (
          <Box sx={{ display: 'flex', alignItems: 'center', ml: 2 }}>
            <Typography variant="body1" sx={{ mr: 2 }}>
              {user.username} ({user.role}){branchName ? ` - Branch: ${branchName}` : ''}
            </Typography>
            <Button color="inherit" onClick={handleLogout}>Logout</Button>
          </Box>
        )}
        <IconButton color="inherit" onClick={onToggle} sx={{ ml: 2 }}>
          <KeyboardArrowUpIcon />
        </IconButton>
      </Toolbar>
    </AppBar>
  );
}

function Layout() {
  const [navbarVisible, setNavbarVisible] = useState(true);
  return (
    <Box sx={{ minHeight: '100vh', bgcolor: '#f5f5f5' }}>
      <Navbar visible={navbarVisible} onToggle={() => setNavbarVisible(false)} />
      {!navbarVisible && (
        <Box sx={{ position: 'fixed', top: 0, left: 0, width: '100vw', zIndex: 1300, display: 'flex', justifyContent: 'flex-end', pt: 1, pr: 16 }}>
          <IconButton color="primary" onClick={() => setNavbarVisible(true)} sx={{ bgcolor: '#fff', borderRadius: 2, boxShadow: 2, mr: 1 }}>
            <KeyboardArrowDownIcon />
          </IconButton>
        </Box>
      )}
      <Container maxWidth={false} disableGutters sx={{ px: 0, width: '100vw' }}>
        <Outlet />
      </Container>
    </Box>
  );
}

function RequireAuth({ children }) {
  const user = JSON.parse(localStorage.getItem('user'));
  const token = localStorage.getItem('token');
  
  // Check if user exists and has a valid token (online or offline)
  if (!user || !token) {
    return <Navigate to="/login" replace />;
  }
  
  // For offline users, make sure they have the offline flag
  if (user.offline && token !== 'offline-token') {
    return <Navigate to="/login" replace />;
  }
  
  return children;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route element={<RequireAuth><Layout /></RequireAuth>}>
        <Route path="/home" element={<Home />} />
        <Route path="/cashier" element={<Cashier />} />
        <Route path="/commissions" element={<Commissions />} />
      </Route>
      <Route path="/" element={<Navigate to="/home" />} />
      <Route path="*" element={<Navigate to="/home" />} />
    </Routes>
  );
}
