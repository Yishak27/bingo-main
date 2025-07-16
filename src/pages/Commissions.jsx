import React, { useState, useMemo } from 'react';
import { Box, Typography, Card, CardContent, TextField, Table, TableHead, TableRow, TableCell, TableBody, Paper, TableContainer, Stack } from '@mui/material';
import { getLocalCommissions } from '../services/commissionService';

export default function Commissions() {
  const user = JSON.parse(localStorage.getItem('user'));
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  // Get all local commissions for this branch
  const allCommissions = useMemo(() => {
    if (!user || !user.branch) return [];
    return getLocalCommissions().filter(c => c.branch === user.branch);
  }, [user]);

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
        <TableContainer component={Paper}>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Date</TableCell>
                <TableCell>Amount</TableCell>
                <TableCell>Percentage</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {filtered.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={3} align="center">No commissions found.</TableCell>
                </TableRow>
              ) : (
                filtered.map((c, idx) => (
                  <TableRow key={idx}>
                    <TableCell>{c.createdAt ? c.createdAt.slice(0, 10) : '-'}</TableCell>
                    <TableCell>{c.amount} Birr</TableCell>
                    <TableCell>{c.percentage || 0}%</TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </Card>
    </Box>
  );
} 