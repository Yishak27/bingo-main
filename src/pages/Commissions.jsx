import React, { useState, useMemo, useEffect } from 'react';
import { Box, Typography, Card, CardContent, TextField, Table, TableHead, TableRow, TableCell, TableBody, Paper, TableContainer, Stack, CircularProgress, Alert, Chip } from '@mui/material';
import { getLocalCommissions, fetchCommissionsFromBackend } from '../services/commissionService';

export default function Commissions() {
  const user = JSON.parse(localStorage.getItem('user'));
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [commissions, setCommissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [isOnline, setIsOnline] = useState(navigator.onLine);

  // Load commissions on component mount
  useEffect(() => {
    loadCommissions();
    
    // Update online status
    const updateOnlineStatus = () => {
      setIsOnline(navigator.onLine);
      if (navigator.onLine) {
        // Reload commissions when coming back online
        loadCommissions();
      }
    };
    
    window.addEventListener('online', updateOnlineStatus);
    window.addEventListener('offline', updateOnlineStatus);
    
    return () => {
      window.removeEventListener('online', updateOnlineStatus);
      window.removeEventListener('offline', updateOnlineStatus);
    };
  }, []);

  const loadCommissions = async () => {
    setLoading(true);
    setError('');
    if (!navigator.onLine) {
      // Instantly load local commissions if offline
      setCommissions(getLocalCommissions());
      setLoading(false);
      return;
    }
    try {
      const fetchedCommissions = await fetchCommissionsFromBackend();
      setCommissions(fetchedCommissions);
    } catch (err) {
      setCommissions(getLocalCommissions());
    } finally {
      setLoading(false);
    }
  };

  // Get all commissions for this branch
  const allCommissions = useMemo(() => {
    if (!user || !user.branch) return [];
    return commissions.filter(c => {
      if (!c.branch) return false;
      if (typeof c.branch === 'string') return c.branch === user.branch;
      if (typeof c.branch === 'object' && c.branch._id) return c.branch._id === user.branch;
      return false;
    });
  }, [commissions, user]);

  // Filter by date
  const filtered = useMemo(() => {
    return allCommissions.filter(c => {
      const date = c.createdAt ? c.createdAt.slice(0, 10) : '';
      const fromMatch = !fromDate || date >= fromDate;
      const toMatch = !toDate || date <= toDate;
      return fromMatch && toMatch;
    });
  }, [allCommissions, fromDate, toDate]);

  const totalCommission = filtered.reduce((sum, c) => sum + (c.amount || 0), 0);

  return (
    <Box sx={{ p: { xs: 2, sm: 3 }, maxWidth: 800, mx: 'auto' }}>
      <Typography variant="h4" component="h1" sx={{ mb: 3 }}>
        My Branch Commissions
      </Typography>
      
      {/* Status indicators */}
      <Box sx={{ display: 'flex', gap: 1, mb: 2, flexWrap: 'wrap' }}>
        <Chip 
          label={isOnline ? 'Online' : 'Offline'} 
          color={isOnline ? 'success' : 'warning'} 
          size="small" 
        />
        {!isOnline && (
          <Chip 
            label="Local Data Only" 
            color="info" 
            size="small" 
          />
        )}
        {loading && (
          <Chip 
            label="Loading..." 
            color="primary" 
            size="small" 
          />
        )}
      </Box>

      {error && (
        <Alert severity="warning" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      <Card sx={{ mb: 3, p: 2, bgcolor: '#f9fafb', boxShadow: 2 }}>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems="center" sx={{ mb: 2 }}>
          <TextField
            label="From Date"
            type="date"
            value={fromDate}
            onChange={e => setFromDate(e.target.value)}
            InputLabelProps={{ shrink: true }}
            sx={{ minWidth: 160 }}
          />
          <TextField
            label="To Date"
            type="date"
            value={toDate}
            onChange={e => setToDate(e.target.value)}
            InputLabelProps={{ shrink: true }}
            sx={{ minWidth: 160 }}
          />
        </Stack>
        
        <Typography variant="h6" color="primary.main" fontWeight={700} sx={{ mb: 2 }}>
          Total Commission: {totalCommission.toLocaleString()} Birr
        </Typography>
        
        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
            <CircularProgress />
          </Box>
        ) : (
          <TableContainer component={Paper}>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>Date</TableCell>
                  <TableCell>Amount</TableCell>
                  <TableCell>Percentage</TableCell>
                  <TableCell>Status</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {filtered.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={4} align="center">
                      {loading ? 'Loading commissions...' : 'No commissions found.'}
                    </TableCell>
                  </TableRow>
                ) : (
                  filtered.map((c, idx) => (
                    <TableRow key={idx}>
                      <TableCell>{c.createdAt ? c.createdAt.slice(0, 10) : '-'}</TableCell>
                      <TableCell>{c.amount} Birr</TableCell>
                      <TableCell>{c.percentage || 15}%</TableCell>
                      <TableCell>
                        {c.synced ? (
                          <Chip label="Synced" color="success" size="small" />
                        ) : (
                          <Chip label="Local" color="warning" size="small" />
                        )}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </Card>
    </Box>
  );
} 