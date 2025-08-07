import { useState, useEffect } from 'react';
import {
  Box, TextField, Button, Typography, Paper, Container, Alert, Chip, InputAdornment, IconButton,
  Checkbox, FormControlLabel, Dialog, DialogTitle, DialogContent, DialogActions
} from '@mui/material';
import { Visibility, VisibilityOff, Email, Person } from '@mui/icons-material';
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
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [signupDialogOpen, setSignupDialogOpen] = useState(false);
  // const theme = useTheme();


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


        if (storedHash && storedUser && storedUser === username && storedHash === inputHash) {
          // Get lastUser from localStorage or fallback to {}
          const lastUserRaw = localStorage.getItem('user');
          let lastUser = {};
          if (lastUserRaw) {
            try {
              lastUser = JSON.parse(lastUserRaw);
            } catch (errr) {
              console.log('error in', errr);
            }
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
    <>
      <Box
        sx={{
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          bgcolor: '#f8f9fa',
          px: 2,
          py: 4
        }}
      >
        <Box sx={{ textAlign: 'center', top:80, position:'absolute' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 2 }}>
            <Box
              sx={{
                width: 40,
                height: 40,
                bgcolor: '#1976d2',
                borderRadius: 2,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
            >
              <Typography sx={{ color: 'white', fontWeight: 'bold', fontSize: '.5rem' }}>
                <img src='logo.png' height={20} width={20}></img>
              </Typography>
            </Box>
            <Typography variant="h5" sx={{ fontWeight: 600, color: '#333' }}>
              KBZ Bingo
            </Typography>
          </Box>
        </Box>

        <Paper
          elevation={0}
          sx={{
            width: '100%',
            maxWidth: 400,
            p: 4,
            borderRadius: 3,
            bgcolor: 'white',
            border: '1px solid #e0e0e0'
          }}
        >
          <Typography
            variant="h4"
            sx={{
              textAlign: 'center',
              mb: 4,
              fontWeight: 600,
              color: '#333'
            }}
          >
            Login to your account
          </Typography>

          {/* Status Chips */}
          <Box sx={{ display: 'flex', justifyContent: 'center', gap: 1, mb: 3 }}>
            <Chip
              label={isOnline ? 'Online' : 'Offline'}
              color={isOnline ? 'success' : 'warning'}
              size="small"
              sx={{ fontWeight: 500 }}
            />
            {!isOnline && hasOfflineCredentials && (
              <Chip
                label="Offline Available"
                color="info"
                size="small"
                sx={{ fontWeight: 500 }}
              />
            )}
          </Box>

          {/* Error Alert */}
          {error && (
            <Alert severity="error" sx={{ mb: 3, borderRadius: 2 }}>
              {error}
            </Alert>
          )}

          {/* Offline Info Alert */}
          {!isOnline && hasOfflineCredentials && !error && (
            <Alert severity="info" sx={{ mb: 3, borderRadius: 2 }}>
              You are offline but have stored credentials.
            </Alert>
          )}

          <Box component="form" onSubmit={handleSubmit}>
            {/* Email Address Field */}
            <Box sx={{ mb: 3 }}>
              <Typography
                variant="body2"
                sx={{
                  mb: 1,
                  fontWeight: 500,
                  color: '#333'
                }}
              >
                Email address
              </Typography>
              <TextField
                required
                fullWidth
                id="username"
                placeholder="your@email.com"
                name="username"
                autoComplete="username"
                autoFocus
                value={username}
                onChange={e => setUsername(e.target.value)}
                sx={{
                  '& .MuiOutlinedInput-root': {
                    borderRadius: 2,
                    bgcolor: '#f8f9fa',
                    '& fieldset': {
                      borderColor: '#e0e0e0',
                    },
                    '&:hover fieldset': {
                      borderColor: '#1976d2',
                    },
                    '&.Mui-focused fieldset': {
                      borderColor: '#1976d2',
                    },
                  },
                }}
              />
            </Box>

            <Box sx={{ mb: 2 }}>
              <Typography
                variant="body2"
                sx={{
                  mb: 1,
                  fontWeight: 500,
                  color: '#333'
                }}
              >
                Password
              </Typography>
              <TextField
                required
                fullWidth
                name="password"
                placeholder="Your password"
                type={showPassword ? 'text' : 'password'}
                id="password"
                autoComplete="current-password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                slotProps={{
                  input: {
                    endAdornment: (
                      <InputAdornment position="end">
                        <IconButton
                          aria-label="toggle password visibility"
                          onClick={() => setShowPassword(!showPassword)}
                          edge="end"
                          sx={{ color: '#666' }}
                        >
                          {showPassword ? <VisibilityOff /> : <Visibility />}
                        </IconButton>
                      </InputAdornment>
                    ),
                  },
                }}
                sx={{
                  '& .MuiOutlinedInput-root': {
                    borderRadius: 2,
                    bgcolor: '#f8f9fa',
                    '& fieldset': {
                      borderColor: '#e0e0e0',
                    },
                    '&:hover fieldset': {
                      borderColor: '#1976d2',
                    },
                    '&.Mui-focused fieldset': {
                      borderColor: '#1976d2',
                    },
                  },
                }}
              />
            </Box>

            {/* Remember Me Checkbox */}
            <FormControlLabel
              control={
                <Checkbox
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  sx={{
                    color: '#666',
                    '&.Mui-checked': {
                      color: '#1976d2',
                    },
                  }}
                />
              }
              label={
                <Typography variant="body2" sx={{ color: '#666' }}>
                  Remember me on this device
                </Typography>
              }
              sx={{ mb: 3 }}
            />

            {/* Sign In Button */}
            <Button
              type="submit"
              fullWidth
              variant="contained"
              disabled={loading}
              sx={{
                py: 1.5,
                mb: 3,
                borderRadius: 2,
                textTransform: 'none',
                fontSize: '1rem',
                fontWeight: 600,
                bgcolor: '#1976d2',
                '&:hover': {
                  bgcolor: '#1565c0',
                },
                '&:disabled': {
                  bgcolor: '#ccc',
                }
              }}
            >
              {loading ? 'Signing In...' : 'Sign in'}
            </Button>

            {/* Sign Up Link */}
            <Typography
              variant="body2"
              sx={{
                textAlign: 'center',
                color: '#666'
              }}
            >
              Don't have account yet?{' '}
              <Button
                variant="text"
                onClick={() => setSignupDialogOpen(true)}
                sx={{
                  textTransform: 'none',
                  fontWeight: 600,
                  color: '#1976d2',
                  p: 0,
                  minWidth: 'auto',
                  '&:hover': {
                    bgcolor: 'transparent',
                    textDecoration: 'underline'
                  }
                }}
              >
                Sign up
              </Button>
            </Typography>
          </Box>
        </Paper>
      </Box>
      <Dialog
        open={signupDialogOpen}
        onClose={() => setSignupDialogOpen(false)}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle sx={{ textAlign: 'center', p: 2 }}>
          <Typography variant="h5" sx={{ fontWeight: 600, color: '#333' }}>
            Registration Required
          </Typography>
        </DialogTitle>
        <DialogContent sx={{ textAlign: 'center', py: 3 }}>
          <Typography variant="body1" sx={{ mb: 2, color: '#666' }}>
            To create a new account, please contact us directly.
          </Typography>
          <Typography variant="body1" sx={{ mb: 3, color: '#333', fontWeight: 500 }}>
            We'll help you get set up with your KBZ Bingo account.
          </Typography>
          <Box sx={{
            bgcolor: '#f8f9fa',
            p: 3,
            borderRadius: 2,
            border: '1px solid #e0e0e0'
          }}>
            <Typography variant="h6" sx={{ mb: 2, color: '#1976d2', fontWeight: 600 }}>
              Contact Information
            </Typography>
            <Typography variant="body2" sx={{ mb: 1, color: '#333' }}>
              Email: zeki@gmail.com
            </Typography>
            <Typography variant="body2" sx={{ mb: 1, color: '#333' }}>
              Phone: +25190000000
            </Typography>
          </Box>
        </DialogContent>
        <DialogActions sx={{ justifyContent: 'center', pb: 3 }}>
          <Button
            onClick={() => setSignupDialogOpen(false)}
            variant="contained"
            sx={{
              px: 4,
              py: 1,
              borderRadius: 2,
              textTransform: 'none',
              fontWeight: 600,
              bgcolor: '#1976d2',
              '&:hover': {
                bgcolor: '#1565c0',
              }
            }}
          >
            Got it
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
} 