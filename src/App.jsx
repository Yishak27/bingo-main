import React, { useEffect, useState } from 'react';
import { Routes, Route, Outlet, Navigate, Link, useNavigate } from 'react-router-dom';
import {
  AppBar, Toolbar, Typography, Container, Box, Button, IconButton,
  useTheme, useMediaQuery, Menu, MenuItem, Avatar, Chip
} from '@mui/material';
import Home from './pages/Home';
import Cashier from './pages/Cashier';
import Login from './pages/Login';
import axios from 'axios';
import Commissions from './pages/Commissions';
import {
  KeyboardArrowUp,
  KeyboardArrowDown,
  Menu as MenuIcon,
  Home as HomeIcon,
  Assessment as CommissionsIcon,
  Person as PersonIcon,
  Logout as LogoutIcon,
  CasinoOutlined
} from '@mui/icons-material';

const API_URL = import.meta.env.VITE_API_URL || 'https://cho-bingo-api.onrender.com/api';

function Navbar({ visible, onToggle }) {
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem('user'));
  const [branchName, setBranchName] = useState('');
  const [mobileMenuAnchor, setMobileMenuAnchor] = useState(null);
  const [userMenuAnchor, setUserMenuAnchor] = useState(null);
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));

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
    setUserMenuAnchor(null);
  };

  const handleMobileMenuOpen = (event) => {
    setMobileMenuAnchor(event.currentTarget);
  };

  const handleMobileMenuClose = () => {
    setMobileMenuAnchor(null);
  };

  const handleUserMenuOpen = (event) => {
    setUserMenuAnchor(event.currentTarget);
  };

  const handleUserMenuClose = () => {
    setUserMenuAnchor(null);
  };

  if (!visible) return null;

  return (
    <AppBar
      position="static"
      elevation={0}
      sx={{
        bgcolor: 'white',
        borderBottom: '1px solid #e0e0e0',
        color: '#333'
      }}
    >
      <Container maxWidth="xl">
        <Toolbar sx={{ px: { xs: 0, sm: 2 }, minHeight: { xs: 56, sm: 64 } }}>
          <Box sx={{
            display: 'flex',
            alignItems: 'center',
            mr: { xs: 2, sm: 4 }
          }}>
            <Box sx={{
              width: { xs: 32, sm: 40 },
              height: { xs: 32, sm: 40 },
              bgcolor: '#1976d2',
              borderRadius: 2,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              mr: { xs: 1, sm: 2 }
            }}>
              <CasinoOutlined sx={{
                fontSize: { xs: 18, sm: 24 },
                color: 'white'
              }} />
            </Box>
            <Typography
              variant="h6"
              sx={{
                fontWeight: 700,
                color: '#1976d2',
                fontSize: { xs: '1.1rem', sm: '1.25rem' },
                display: { xs: 'none', sm: 'block' }
              }}
            >
              KBZ Bingo
            </Typography>
          </Box>

          {!isMobile && (
            <Box sx={{
              display: 'flex',
              alignItems: 'center',
              gap: 1,
              flexGrow: 1
            }}>
              <Button
                component={Link}
                to="/home"
                startIcon={<HomeIcon />}
                sx={{
                  color: '#666',
                  textTransform: 'none',
                  fontWeight: 500,
                  px: 2,
                  py: 1,
                  borderRadius: 2,
                  '&:hover': {
                    bgcolor: 'rgba(25, 118, 210, 0.08)',
                    color: '#1976d2'
                  }
                }}
              >
                Home
              </Button>
              <Button
                component={Link}
                to="/commissions"
                startIcon={<CommissionsIcon />}
                sx={{
                  color: '#666',
                  textTransform: 'none',
                  fontWeight: 500,
                  px: 2,
                  py: 1,
                  borderRadius: 2,
                  '&:hover': {
                    bgcolor: 'rgba(25, 118, 210, 0.08)',
                    color: '#1976d2'
                  }
                }}
              >
                Commissions
              </Button>
            </Box>
          )}

          {isMobile && (
            <Box sx={{ flexGrow: 1, display: 'flex', justifyContent: 'center' }}>
              <Typography
                variant="h6"
                sx={{
                  fontWeight: 700,
                  color: '#1976d2',
                  fontSize: '1.1rem'
                }}
              >
                KBZ Bingo
              </Typography>
            </Box>
          )}

          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Chip
              label={user?.offline ? 'Offline' : 'Online'}
              size="small"
              color={user?.offline ? 'warning' : 'success'}
              sx={{
                display: { xs: 'none', sm: 'flex' },
                fontWeight: 500,
                fontSize: '0.75rem'
              }}
            />

            {user && (
              <Box sx={{ display: 'flex', alignItems: 'center' }}>
                <IconButton
                  onClick={handleUserMenuOpen}
                  sx={{
                    p: 0.5,
                    ml: 1,
                    border: '2px solid transparent',
                    '&:hover': {
                      border: '2px solid #e0e0e0'
                    }
                  }}
                >
                  <Avatar
                    sx={{
                      width: { xs: 32, sm: 36 },
                      height: { xs: 32, sm: 36 },
                      bgcolor: '#1976d2',
                      fontSize: { xs: '0.875rem', sm: '1rem' },
                      fontWeight: 600
                    }}
                  >
                    {user.username?.charAt(0)?.toUpperCase() || 'U'}
                  </Avatar>
                </IconButton>

                {!isMobile && (
                  <Box sx={{ ml: 2, display: { xs: 'none', md: 'block' } }}>
                    <Typography
                      variant="body2"
                      sx={{
                        fontWeight: 600,
                        color: '#333',
                        lineHeight: 1.2
                      }}
                    >
                      {user.username}
                    </Typography>
                    <Typography
                      variant="caption"
                      sx={{
                        color: '#666',
                        display: 'block',
                        lineHeight: 1.2
                      }}
                    >
                      {user.role}{branchName ? ` • ${branchName}` : ''}
                    </Typography>
                  </Box>
                )}
              </Box>
            )}

            {isMobile && (
              <IconButton
                onClick={handleMobileMenuOpen}
                sx={{
                  color: '#666',
                  ml: 1,
                  '&:hover': {
                    bgcolor: 'rgba(0, 0, 0, 0.04)'
                  }
                }}
              >
                <MenuIcon />
              </IconButton>
            )}

            <IconButton
              onClick={onToggle}
              sx={{
                color: '#666',
                ml: 1,
                '&:hover': {
                  bgcolor: 'rgba(0, 0, 0, 0.04)'
                }
              }}
            >
              <KeyboardArrowUp />
            </IconButton>
          </Box>

          <Menu
            anchorEl={mobileMenuAnchor}
            open={Boolean(mobileMenuAnchor)}
            onClose={handleMobileMenuClose}
            PaperProps={{
              sx: {
                mt: 1,
                minWidth: 200,
                boxShadow: '0 4px 20px rgba(0,0,0,0.1)',
                border: '1px solid #e0e0e0'
              }
            }}
          >
            <MenuItem
              component={Link}
              to="/home"
              onClick={handleMobileMenuClose}
              sx={{ py: 1.5 }}
            >
              <HomeIcon sx={{ mr: 2, color: '#666' }} />
              Home
            </MenuItem>
            <MenuItem
              component={Link}
              to="/commissions"
              onClick={handleMobileMenuClose}
              sx={{ py: 1.5 }}
            >
              <CommissionsIcon sx={{ mr: 2, color: '#666' }} />
              Commissions
            </MenuItem>
          </Menu>

          <Menu
            anchorEl={userMenuAnchor}
            open={Boolean(userMenuAnchor)}
            onClose={handleUserMenuClose}
            PaperProps={{
              sx: {
                mt: 1,
                minWidth: 220,
                boxShadow: '0 4px 20px rgba(0,0,0,0.1)',
                border: '1px solid #e0e0e0'
              }
            }}
          >
            <Box sx={{ px: 2, py: 1.5, borderBottom: '1px solid #f0f0f0' }}>
              <Typography variant="body2" fontWeight={600} color="#333">
                {user?.username}
              </Typography>
              <Typography variant="caption" color="#666">
                {user?.role}{branchName ? ` • ${branchName}` : ''}
              </Typography>
              <Box sx={{ mt: 1 }}>
                <Chip
                  label={user?.offline ? 'Offline' : 'Online'}
                  size="small"
                  color={user?.offline ? 'warning' : 'success'}
                  sx={{ fontSize: '0.7rem' }}
                />
              </Box>
            </Box>

            <MenuItem onClick={handleLogout} sx={{ py: 1.5, color: '#d32f2f' }}>
              <LogoutIcon sx={{ mr: 2 }} />
              Logout
            </MenuItem>
          </Menu>
        </Toolbar>
      </Container>
    </AppBar>
  );
}

function Layout() {
  const [navbarVisible, setNavbarVisible] = useState(true);
  // const theme = useTheme();


  return (
    <Box sx={{ minHeight: '100vh', bgcolor: '#f8f9fa' }}>
      <Navbar visible={navbarVisible} onToggle={() => setNavbarVisible(false)} />
      {!navbarVisible && (
        <Box sx={{
          position: 'fixed',
          top: { xs: 8, sm: 12 },
          right: { xs: 8, sm: 16 },
          zIndex: 1300
        }}>
          <IconButton
            onClick={() => setNavbarVisible(true)}
            sx={{
              bgcolor: 'white',
              borderRadius: 2,
              boxShadow: '0 4px 20px rgba(0,0,0,0.15)',
              border: '1px solid #e0e0e0',
              width: { xs: 40, sm: 48 },
              height: { xs: 40, sm: 48 },
              color: '#1976d2',
              '&:hover': {
                bgcolor: '#f8f9fa',
                boxShadow: '0 6px 25px rgba(0,0,0,0.2)'
              }
            }}
          >
            <KeyboardArrowDown />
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
