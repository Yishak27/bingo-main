import { useState, useEffect } from 'react';
import { Box, TextField, Button, Typography, Paper, Container, Alert, Chip } from '@mui/material';
import { login } from '../services/api';

// Add hashString helper using browser crypto API
async function hashString(str) {
  const encoder = new TextEncoder();
  const data = encoder.encode(str);
  const hashBuffer = await window.crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(hashBuffer)).map(b => b.toString(16).padStart(2, '0')).join('');
}

export default function Login() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [hasOfflineCredentials, setHasOfflineCredentials] = useState(false);

  useEffect(() => {
    const updateOnlineStatus = () => {
      setIsOnline(navigator.onLine);
      const hasCreds = !!(localStorage.getItem('offline_login_hash') && localStorage.getItem('offline_login_user'));
      setHasOfflineCredentials(hasCreds);
    };

    updateOnlineStatus();
    window.addEventListener('online', updateOnlineStatus);
    window.addEventListener('offline', updateOnlineStatus);

    return () => {
      window.removeEventListener('online', updateOnlineStatus);
      window.removeEventListener('offline', updateOnlineStatus);
    };
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
  
    try {
      const data = await login(username, password);
      console.log('Login API response:', data);
  
      // Store token and full user object including branch
      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));
  
      // Store offline login hash + username for offline login
      const loginHash = await hashString(username + ':' + password);
      localStorage.setItem('offline_login_hash', loginHash);
      localStorage.setItem('offline_login_user', username);
  
      // Redirect after successful login
      window.location.href = '/';
    } catch (err) {
      // Offline login fallback as before
      if (!navigator.onLine || (err.message && err.message.includes('Network Error'))) {
        const storedHash = localStorage.getItem('offline_login_hash');
        const storedUser = localStorage.getItem('offline_login_user');
        const inputHash = await hashString(username + ':' + password);
        const lastUser = JSON.parse(localStorage.getItem('user') || '{}');
  
        if (storedHash && storedUser && storedUser === username && storedHash === inputHash) {
          // Get lastUser from localStorage or fallback to {}
          const lastUserRaw = localStorage.getItem('user');
          let lastUser = {};
          if (lastUserRaw) {
            try {
              lastUser = JSON.parse(lastUserRaw);
            } catch {}
          }
          // Ensure branch is included (fallback to empty string or any default)
          const branch = lastUser.branch || '';
        
          localStorage.setItem('token', 'offline-token');
          localStorage.setItem('user', JSON.stringify({ 
            ...lastUser, 
            username, 
            offline: true,
            branch // important! include branch here
          }));
          window.location.href = '/';
          return;
        }
         else {
          if (!storedHash || !storedUser) {
            setError('No offline credentials found. Please connect to the internet and log in at least once to enable offline access.');
          } else {
            setError('Offline login failed. Please check your username and password, or connect to the internet to log in.');
          }
          setLoading(false);
          return;
        }
      } else {
        setError(err.response?.data?.msg || 'Login failed');
      }
    } finally {
      setLoading(false);
    }
  };
  

  return (
    <Container component="main" maxWidth="xs">
      <Box
        sx={{
          marginTop: 4,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          minHeight: '100vh',
          justifyContent: 'center',
        }}
      >
        <Paper elevation={6} sx={{ 
          padding: 4, 
          width: '100%', 
          borderRadius: 3,
          background: 'linear-gradient(135deg, #ffffff 0%, #f8f9fa 100%)',
          border: '1px solid #e0e0e0'
        }}>
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', mb: 3 }}>
            <img src="/logo.png" alt="KBZ Bingo Logo" style={{ height: 50, marginRight: 12 }} />
            <Typography component="h1" variant="h4" sx={{ fontWeight: 'bold', color: '#1976d2' }}>
              KBZ Bingo
            </Typography>
          </Box>
          <Typography component="h2" variant="h6" align="center" gutterBottom sx={{ color: '#666', mb: 3 }}>
            Login to your account
          </Typography>
          <Box sx={{ display: 'flex', justifyContent: 'center', gap: 1, mb: 2 }}>
            <Chip 
              label={isOnline ? 'Online' : 'Offline'} 
              color={isOnline ? 'success' : 'warning'} 
              size="small" 
            />
            {!isOnline && hasOfflineCredentials && (
              <Chip 
                label="Offline Login Available" 
                color="info" 
                size="small" 
              />
            )}
          </Box>
          {error && (
            <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>
          )}
          {!isOnline && hasOfflineCredentials && !error && (
            <Alert severity="info" sx={{ mb: 2 }}>
              You are offline but have stored credentials. You can log in using your previously saved username and password.
            </Alert>
          )}

          <Box component="form" onSubmit={handleSubmit} sx={{ mt: 1 }}>
            <TextField
              margin="normal"
              required
              fullWidth
              id="username"
              label="Username"
              name="username"
              autoComplete="username"
              autoFocus
              value={username}
              onChange={e => setUsername(e.target.value)}
              sx={{
                '& .MuiOutlinedInput-root': {
                  borderRadius: 2,
                }
              }}
            />
            <TextField
              margin="normal"
              required
              fullWidth
              name="password"
              label="Password"
              type="password"
              id="password"
              autoComplete="current-password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              sx={{
                '& .MuiOutlinedInput-root': {
                  borderRadius: 2,
                }
              }}
            />
            <Button
              type="submit"
              fullWidth
              variant="contained"
              sx={{ 
                mt: 3, 
                mb: 2, 
                py: 1.5,
                fontSize: '1.1rem',
                fontWeight: 'bold',
                borderRadius: 2,
                background: 'linear-gradient(135deg, #1976d2 0%, #1565c0 100%)',
                '&:hover': {
                  background: 'linear-gradient(135deg, #1565c0 0%, #0d47a1 100%)',
                }
              }}
              disabled={loading}
            >
              {loading ? 'Signing In...' : 'Sign In'}
            </Button>
          </Box>
        </Paper>
      </Box>
    </Container>
  );
} 