import React, { useState, useEffect } from 'react';
import { Box, Typography, TextField, Button, Chip, Stack, Paper, Card, CardContent, Divider } from '@mui/material';
import { useNavigate } from 'react-router-dom';
import { getBingoCard } from '../utils';
import Swal from 'sweetalert2';
import CasinoIcon from '@mui/icons-material/Casino';
import IconButton from '@mui/material/IconButton';
import CloseIcon from '@mui/icons-material/Close';
import { MenuItem, Select, InputLabel, FormControl } from '@mui/material';
import { addCommission, syncCommissions, getBranchTotalCommission } from '../services/commissionService';

const WINNING_PATTERNS = [
  { value: 'any_row_or_column', label: 'Any Row or Any Column' },
  { value: 'any_row', label: 'Any Row' },
  { value: 'any_column', label: 'Any Column' },
  { value: 'diagonal', label: 'Diagonal' },
  { value: 'four_corners', label: 'Four Corners' },
  { value: 'blackout', label: 'Full Card (Blackout)' },
];

function BingoCard({ card }) {
  if (!card) return null;
  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
      {/* BINGO Letters Header */}
      <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', width: 260, mb: 1 }}>
        {['B', 'I', 'N', 'G', 'O'].map((letter, idx) => (
          <Box key={letter} sx={{ textAlign: 'center', fontWeight: 'bold', fontSize: 20, color: 'primary.main', letterSpacing: 2 }}>
            {letter}
          </Box>
        ))}
      </Box>
      <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 1, width: 260, m: '0 auto', boxShadow: 2, border: '1px solid #ccc', borderRadius: 2, bgcolor: 'white' }}>
        {card.map((row, r) =>
          row.map((num, c) => {
            const isFree = r === 2 && c === 2;
            return (
              <Paper
                key={`${r}-${c}`}
                sx={{
                  height: 40,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  bgcolor: isFree ? 'primary.main' : 'background.paper',
                  color: isFree ? 'white' : 'text.primary',
                  fontWeight: isFree ? 'bold' : 'normal',
                  border: isFree ? '2px solid #43a047' : '1px solid #ccc',
                  fontSize: 16,
                  borderRadius: 2,
                  transition: 'box-shadow 0.2s',
                  boxShadow: isFree ? 4 : 1,
                }}
                elevation={isFree ? 4 : 1}
              >
                {isFree ? 'FREE' : num}
              </Paper>
            );
          })
        )}
      </Box>
    </Box>
  );
}

export default function Home() {
  const [input, setInput] = useState('');
  const [cards, setCards] = useState([]);
  const [error, setError] = useState('');
  const [previewCard, setPreviewCard] = useState(null);
  const [betAmount, setBetAmount] = useState('');
  const navigate = useNavigate();
  const [branchTotalCommission, setBranchTotalCommission] = useState(0);

  // Load bet amount from localStorage on mount
  useEffect(() => {
    const savedBet = localStorage.getItem('bingo_bet_amount');
    if (savedBet) setBetAmount(savedBet);
  }, []);

  // Save bet amount to localStorage when changed
  useEffect(() => {
    if (betAmount) localStorage.setItem('bingo_bet_amount', betAmount);
  }, [betAmount]);

  useEffect(() => {
    syncCommissions();
    setBranchTotalCommission(getBranchTotalCommission());
  }, []);

  const isBetValid = betAmount && !isNaN(parseFloat(betAmount)) && parseFloat(betAmount) > 0;

  // Only lock bet amount after the first card is added
  const [betLocked, setBetLocked] = useState(false);
  const [winningPattern, setWinningPattern] = useState(WINNING_PATTERNS[0].value);

  // Winning amount calculation
  const totalBet = isBetValid ? parseFloat(betAmount) * cards.length : 0;
  const commission = totalBet * 0.15;
  const winningAmount = totalBet - commission;

  // Get latest called number from localStorage
  let latestCalledNumber = null;
  try {
    const calledNumbers = JSON.parse(localStorage.getItem('bingo_called_numbers')) || [];
    if (calledNumbers.length > 0) latestCalledNumber = calledNumbers[calledNumbers.length - 1];
  } catch {}

  const handleAdd = () => {
    if (!isBetValid) {
      Swal.fire({
        icon: 'warning',
        title: 'Bet Amount Required',
        text: 'Please enter a valid bet amount before registering cards.',
        confirmButtonColor: '#3085d6',
      });
      return;
    }
    const num = parseInt(input, 10);
    if (isNaN(num) || num < 1 || num > 400) {
      setError('Enter a valid card number (1-400)');
      return;
    }
    if (cards.includes(num)) {
      setError('Card already selected');
      return;
    }
    setCards([...cards, num]);
    setInput('');
    setError('');
    if (!betLocked) setBetLocked(true); // Lock bet after first card is added
  };

  const handleRemove = (num) => {
    setCards(cards.filter(c => c !== num));
  };

  const handlePreview = async () => {
    if (!isBetValid) {
      Swal.fire({
        icon: 'warning',
        title: 'Bet Amount Required',
        text: 'Please enter a valid bet amount before previewing cards.',
        confirmButtonColor: '#3085d6',
      });
      return;
    }
    const num = parseInt(input, 10);
    if (isNaN(num) || num < 1 || num > 400) {
      setPreviewCard(null);
      setError('Enter a valid card number (1-400)');
      return;
    }
    setError('');
    const card = await getBingoCard(num);
    setPreviewCard(card);
  };

  const handleChangeBet = () => {
    setBetLocked(false);
    setBetAmount('');
    setCards([]); // Clear cards when changing bet amount
  };

  const handleStartGame = () => {
    if (!betAmount || isNaN(parseFloat(betAmount)) || parseFloat(betAmount) <= 0) {
      Swal.fire({
        icon: 'warning',
        title: 'Bet Amount Required',
        text: 'Please enter a valid bet amount before starting the game.',
        confirmButtonColor: '#3085d6',
      });
      return;
    }
    // Add commission record before navigating
    try {
      addCommission({ amount: commission, percentage: 12 });
      syncCommissions();
    } catch (e) {
      // Optionally show error or log
    }
    navigate('/cashier', { state: { cards, betAmount: parseFloat(betAmount), winningPattern } });
  };

  return (
    <Box sx={{ minHeight: '100vh', bgcolor: 'linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%)', py: 0, overflowX: 'hidden' }}>
      <Card sx={{ mb: 3, p: 2, bgcolor: '#f9fafb', boxShadow: 2, maxWidth: 400, mx: 'auto' }}>
        <Typography variant="h6" color="primary.main" fontWeight={700}>
          Your Branch Total Commission: {branchTotalCommission.toLocaleString()} Birr
        </Typography>
      </Card>
      {/* --- CALLED NUMBER BIG DISPLAY REMOVED --- */}
      <Card sx={{ width: '100%', maxWidth: 1200, mx: 'auto', mt: 6, boxShadow: 8, borderRadius: 4, p: 2 }}>
        <CardContent sx={{ width: '100%', maxWidth: '100vw' }}>
          <Stack direction="row" alignItems="center" spacing={2} sx={{ mb: 2 }}>
            <CasinoIcon sx={{ fontSize: 40, color: 'primary.main' }} />
            <Typography variant="h4" fontWeight={700} color="primary.main">Register Player Cards</Typography>
          </Stack>
          <Divider sx={{ mb: 3 }} />
          <FormControl sx={{ minWidth: 200, mb: 2 }}>
            <InputLabel id="winning-pattern-label">Winning Pattern</InputLabel>
            <Select
              labelId="winning-pattern-label"
              value={winningPattern}
              label="Winning Pattern"
              onChange={e => setWinningPattern(e.target.value)}
            >
              {WINNING_PATTERNS.map(opt => (
                <MenuItem key={opt.value} value={opt.value}>{opt.label}</MenuItem>
              ))}
            </Select>
          </FormControl>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems="center" sx={{ mb: 2 }}>
            <TextField
              label="Card Number (1-400)"
              value={input}
              onChange={e => setInput(e.target.value.replace(/[^0-9]/g, ''))}
              type="number"
              InputProps={{ inputProps: { min: 1, max: 400 } }}
              sx={{ width: 200, borderRadius: 2 }}
              disabled={!isBetValid}
            />
            <TextField
              label="Bet Amount"
              value={betAmount}
              onChange={e => setBetAmount(e.target.value.replace(/[^0-9.]/g, ''))}
              type="number"
              InputProps={{ inputProps: { min: 0, step: 0.01 }, readOnly: betLocked }}
              sx={{ width: 150, borderRadius: 2 }}
              disabled={betLocked}
            />
            {betLocked && (
              <Button variant="outlined" color="warning" onClick={handleChangeBet} sx={{ height: 40, borderRadius: 2 }}>
                Change Bet Amount
              </Button>
            )}
            <Button variant="contained" color="primary" onClick={handleAdd} disabled={!isBetValid} sx={{ borderRadius: 2, fontWeight: 600 }}>
              Add Card
            </Button>
            <Button variant="outlined" color="secondary" onClick={handlePreview} disabled={!isBetValid} sx={{ borderRadius: 2, fontWeight: 600 }}>
              Preview Card
            </Button>
          </Stack>
          {error && <Typography color="error" sx={{ mb: 2 }}>{error}</Typography>}
          {previewCard && (
            <Box sx={{ mb: 3, position: 'relative', display: 'inline-block' }}>
              <Typography variant="subtitle1">Preview:</Typography>
              <IconButton
                size="small"
                onClick={() => setPreviewCard(null)}
                sx={{ position: 'absolute', top: 0, right: 0, zIndex: 2 }}
              >
                <CloseIcon fontSize="small" />
              </IconButton>
              <BingoCard card={previewCard} />
            </Box>
          )}
          <Box sx={{ mb: 3 }}>
            <Typography variant="h6" color="text.secondary">Selected Cards</Typography>
            <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap', mt: 1 }}>
              {cards.map(num => (
                <Chip key={num} label={num} onDelete={() => handleRemove(num)} color="success" sx={{ fontWeight: 600, fontSize: 16, borderRadius: 2, boxShadow: 1, m: 0.5 }} />
              ))}
            </Stack>
            {isBetValid && cards.length > 0 && (
              <Card sx={{ mt: 3, bgcolor: '#f9fafb', borderRadius: 3, boxShadow: 2, p: 2 }}>
                <Typography variant="subtitle1">Total Bet: <b>{totalBet.toFixed(2)}</b></Typography>
                <Typography variant="subtitle1" color="error">Commission (15%): <b>{commission.toFixed(2)}</b></Typography>
                <Typography variant="subtitle1" color="success.main">Winning Amount: <b>{winningAmount.toFixed(2)}</b></Typography>
                <Typography variant="subtitle1" color="primary">Winning Pattern: <b>{WINNING_PATTERNS.find(p => p.value === winningPattern)?.label}</b></Typography>
              </Card>
            )}
          </Box>
          <Button
            variant="contained"
            color="success"
            size="large"
            disabled={cards.length === 0}
            onClick={handleStartGame}
            sx={{ width: 220, borderRadius: 3, fontWeight: 700, fontSize: 18, py: 1.5, boxShadow: 3, mt: 2 }}
          >
            Start Game
          </Button>
        </CardContent>
      </Card>
      <Box sx={{ mt: 4, textAlign: 'center' }}>
        <Typography variant="body2" color="text.secondary">
          You can register multiple cards. Each card number must be unique and between 1 and 400.
        </Typography>
      </Box>
    </Box>
  );
} 
