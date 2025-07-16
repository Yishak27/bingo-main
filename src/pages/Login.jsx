import { useState } from 'react';
import { Box, TextField, Button, Typography, Paper, Container, Alert } from '@mui/material';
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

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    // Offline login logic
    if (!navigator.onLine) {
      const storedHash = localStorage.getItem('offline_login_hash');
      const storedUser = localStorage.getItem('offline_login_user');
      const inputHash = await hashString(username + ':' + password);
      if (storedHash && storedUser && storedUser === username && storedHash === inputHash) {
        // Set fake token and user for offline session
        localStorage.setItem('token', 'offline-token');
        localStorage.setItem('user', JSON.stringify({ username, offline: true }));
        window.location.href = '/';
        return;
      } else {
        setError('Offline login failed. Please connect to the internet to log in at least once.');
        setLoading(false);
        return;
      }
    }
    try {
      const data = await login(username, password);
      // Store token in localStorage for persistence
      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));
      // Store hash for offline login
      const loginHash = await hashString(username + ':' + password);
      localStorage.setItem('offline_login_hash', loginHash);
      localStorage.setItem('offline_login_user', username);
      // Redirect to home or dashboard
      window.location.href = '/';
    } catch (err) {
      setError(err.response?.data?.msg || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Container component="main" maxWidth="xs">
      <Box
        sx={{
          marginTop: 8,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
        }}
      >
        <Paper elevation={3} sx={{ padding: 4, width: '100%' }}>
          <Typography component="h1" variant="h5" align="center" gutterBottom>
            Bingo Login
          </Typography>
          {error && (
            <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>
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
            />
            <Button
              type="submit"
              fullWidth
              variant="contained"
              sx={{ mt: 3, mb: 2 }}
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