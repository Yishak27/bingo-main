import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Box, Typography, Button, Stack, Grid, Chip, TextField, Paper, CircularProgress, Card, CardContent, Divider, Container, useTheme, useMediaQuery } from '@mui/material';
import { useLocation, useNavigate } from 'react-router-dom';
import { getBingoCard } from '../utils';
import CasinoIcon from '@mui/icons-material/Casino';
import VolumeUpIcon from '@mui/icons-material/VolumeUp';
import Dialog from '@mui/material/Dialog';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import Confetti from 'react-confetti';
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents';
import { keyframes } from '@mui/system';
import { addCommission } from '../services/commissionService';
import {
  PlayArrow,
  Pause,
  Stop,
  Refresh,
  Home as HomeIcon,
  Speed,
  CheckCircle
} from '@mui/icons-material';

function getAllNumbers() {
  return Array.from({ length: 75 }, (_, i) => i + 1);
}

// Add four corners and cross (corners of free) logic
function checkWin(card, calledNumbers, pattern) {
  if (!card) return false;
  const marked = card.map(row => row.map(num => num === 0 || calledNumbers.includes(num)));
  // Helper functions
  const isRowMarked = r => marked[r].every(Boolean);
  const isColMarked = c => marked.every(row => row[c]);
  const isMainDiag = [0, 1, 2, 3, 4].every(i => marked[i][i]);
  const isAntiDiag = [0, 1, 2, 3, 4].every(i => marked[i][4 - i]);
  const isFourCorners = marked[0][0] && marked[0][4] && marked[4][0] && marked[4][4];
  // Cross: four corners of the free space (1,2), (2,1), (2,3), (3,2)
  const isCross = marked[1][2] && marked[2][1] && marked[2][3] && marked[3][2];
  let lines = 0;
  for (let r = 0; r < 5; r++) if (isRowMarked(r)) lines++;
  for (let c = 0; c < 5; c++) if (isColMarked(c)) lines++;
  if (isMainDiag) lines++;
  if (isAntiDiag) lines++;
  if (isFourCorners) lines++;
  if (isCross) lines++;
  if (pattern === 'one_line') return lines >= 1;
  if (pattern === 'two_line') return lines >= 2;
  if (pattern === 'three_line') return lines >= 3;
  // fallback
  return false;
}

// Returns all winning lines (rows, cols, diags, corners, cross) for highlighting based on pattern
function getWinningLines(card, calledNumbers, pattern) {
  if (!card) return [];
  const marked = card.map(row => row.map(num => num === 0 || calledNumbers.includes(num)));
  const lines = [];
  // Helper functions
  const isRowMarked = r => marked[r].every(Boolean);
  const isColMarked = c => marked.every(row => row[c]);
  const isMainDiag = [0, 1, 2, 3, 4].every(i => marked[i][i]);
  const isAntiDiag = [0, 1, 2, 3, 4].every(i => marked[i][4 - i]);
  const isFourCorners = marked[0][0] && marked[0][4] && marked[4][0] && marked[4][4];
  const isCross = marked[1][2] && marked[2][1] && marked[2][3] && marked[3][2];
  for (let r = 0; r < 5; r++) if (isRowMarked(r)) lines.push({ type: 'row', index: r });
  for (let c = 0; c < 5; c++) if (isColMarked(c)) lines.push({ type: 'col', index: c });
  if (isMainDiag) lines.push({ type: 'diag', index: 0 });
  if (isAntiDiag) lines.push({ type: 'diag', index: 1 });
  if (isFourCorners) lines.push({ type: 'corners' });
  if (isCross) lines.push({ type: 'cross' });
  if (pattern === 'one_line') return lines.length > 0 ? [lines[0]] : [];
  if (pattern === 'two_line') return lines.length >= 2 ? lines.slice(0, 2) : [];
  if (pattern === 'three_line') return lines.length >= 3 ? lines.slice(0, 3) : [];
  return [];
}

// Add keyframes for winning animation
const winPulse = keyframes`
  0% { box-shadow: 0 0 0 0 #ffd70088; }
  50% { box-shadow: 0 0 16px 8px #ffd700cc; }
  100% { box-shadow: 0 0 0 0 #ffd70088; }
`;

// In BingoCard, update to highlight corners and cross
function BingoCard({ card, calledNumbers, highlightWin, winningLines = [] }) {
  if (!card) return null;
  const marked = card.map(row => row.map(num => num === 0 || calledNumbers.includes(num)));
  return (
    <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 1, width: 260, m: '0 auto', boxShadow: highlightWin ? 6 : 1, border: highlightWin ? '3px solid #43a047' : '1px solid #ccc', borderRadius: 2, bgcolor: highlightWin ? '#e8f5e9' : 'white' }}>
      {card.map((row, r) =>
        row.map((num, c) => {
          const isFree = r === 2 && c === 2;
          const isMarked = marked[r][c];
          let isWinningCell = false;
          if (highlightWin && winningLines && winningLines.length > 0) {
            for (const line of winningLines) {
              if (line.type === 'row' && line.index === r) isWinningCell = true;
              if (line.type === 'col' && line.index === c) isWinningCell = true;
              if (line.type === 'diag' && line.index === 0 && r === c) isWinningCell = true;
              if (line.type === 'diag' && line.index === 1 && r + c === 4) isWinningCell = true;
              if (line.type === 'corners' && ((r === 0 && c === 0) || (r === 0 && c === 4) || (r === 4 && c === 0) || (r === 4 && c === 4))) isWinningCell = true;
              // Only highlight the four numbers around the free space for cross
              if (line.type === 'cross' && ((r === 1 && c === 2) || (r === 2 && c === 1) || (r === 2 && c === 3) || (r === 3 && c === 2))) isWinningCell = true;
            }
          }
          return (
            <Paper
              key={`${r}-${c}`}
              sx={{
                height: 40,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                bgcolor: isFree ? 'error.main' : isWinningCell ? '#ffd700' : isMarked ? '#a5d6a7' : 'background.paper',
                color: isFree ? 'white' : 'text.primary',
                fontWeight: isFree ? 'bold' : 'normal',
                border: isMarked ? '2px solid #43a047' : '1px solid #ccc',
                fontSize: 16,
                animation: isWinningCell ? `${winPulse} 1.2s infinite` : 'none',
                zIndex: isWinningCell ? 2 : 1,
              }}
              elevation={isMarked ? 4 : 1}
            >
              {isFree ? 'FREE' : num}
            </Paper>
          );
        })
      )}
    </Box>
  );
}

const SPEED_OPTIONS = [
  { label: '1 sec', value: 1000 },
  { label: '2 sec', value: 2000 },
  { label: '3 sec', value: 3000 },
  { label: '5 sec', value: 5000 },
];

function getBingoLetter(number) {
  if (number >= 1 && number <= 15) return 'B';
  if (number >= 16 && number <= 30) return 'I';
  if (number >= 31 && number <= 45) return 'N';
  if (number >= 46 && number <= 60) return 'G';
  if (number >= 61 && number <= 75) return 'O';
  return '';
}

// Add fade-in animation for dialog content
const fadeIn = keyframes`
  from { opacity: 0; transform: scale(0.95); }
  to { opacity: 1; transform: scale(1); }
`;

// Custom drawShape for larger confetti
function drawBigConfetti(ctx) {
  ctx.beginPath();
  ctx.arc(0, 0, 12, 0, 2 * Math.PI);
  ctx.fill();
}

export default function Cashier() {
  const location = useLocation();
  const navigate = useNavigate();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const isSmallMobile = useMediaQuery(theme.breakpoints.down('sm'));

  const [registeredCards, setRegisteredCards] = useState(() => location.state?.cards || []);
  const [betAmount, setBetAmount] = useState(() => location.state?.betAmount || null);
  const winningPattern = location.state?.winningPattern || 'one_line';
  const [calledNumbers, setCalledNumbers] = useState([]);
  const calledNumbersRef = useRef([]);
  const intervalRef = useRef(null);
  const [isCalling, setIsCalling] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [callInterval, setCallInterval] = useState(2000);
  const [currentNumber, setCurrentNumber] = useState(null);
  const timerRef = useRef(null);
  const [winnerInput, setWinnerInput] = useState('');
  const [winnerCard, setWinnerCard] = useState(null);
  const [winnerResult, setWinnerResult] = useState(null);
  const [cardsData, setCardsData] = useState({});
  const [loadingCards, setLoadingCards] = useState(false);
  // Audio
  const audioRef = useRef(null);
  const [audioLoading, setAudioLoading] = useState(false);
  const [audioPlaying, setAudioPlaying] = useState(false);
  const prevNumberRef = useRef(null);
  const [isAutoCalling, setIsAutoCalling] = useState(false);
  const [winnerDialogOpen, setWinnerDialogOpen] = useState(false);
  const [showConfetti, setShowConfetti] = useState(false);
  const [errorDialogOpen, setErrorDialogOpen] = useState(false);
  const [errorDialogMsg, setErrorDialogMsg] = useState("");
  const autoCallCancelledRef = useRef(false);
  const winnerAudioRef = useRef(null);

  // Save cards to localStorage for reloads
  useEffect(() => {
    if (registeredCards.length > 0) {
      localStorage.setItem('bingo_cards', JSON.stringify(registeredCards));
    }
  }, [registeredCards]);
  useEffect(() => {
    if (registeredCards.length === 0) {
      const saved = localStorage.getItem('bingo_cards');
      if (saved) setRegisteredCards(JSON.parse(saved));
    }
  }, []);

  // Load all cards for registeredCards
  useEffect(() => {
    let cancelled = false;
    async function loadAll() {
      setLoadingCards(true);
      const data = {};
      for (const num of registeredCards) {
        data[num] = await getBingoCard(num);
      }
      if (!cancelled) {
        setCardsData(data);
        setLoadingCards(false);

        // Add commission for this game if not already added
        if (registeredCards.length > 0 && betAmount) {
          const totalBet = parseFloat(betAmount) * registeredCards.length;
          const commissionAmount = totalBet * 0.15;

          // Check if commission for this game was already added
          const gameId = `${registeredCards.join(',')}-${betAmount}-${Date.now()}`;
          const existingCommissions = JSON.parse(localStorage.getItem('bingo_commissions') || '[]');
          const alreadyAdded = existingCommissions.some(c =>
            c.gameId === gameId ||
            (c.amount === commissionAmount && c.createdAt &&
              new Date(c.createdAt).getTime() > Date.now() - 60000) // Within last minute
          );

          if (!alreadyAdded) {
            console.log('Adding commission for game:', { totalBet, commissionAmount, cards: registeredCards });
            addCommission({
              amount: commissionAmount,
              percentage: 15,
              gameId: gameId
            });
          }
        }
      }
    }
    if (registeredCards.length > 0) loadAll();
    else setCardsData({});
    return () => { cancelled = true; };
  }, [registeredCards, betAmount]);

  // Remove intervalRef and setInterval-based auto-calling
  // Use audio-synchronized auto-calling
  const [autoCallActive, setAutoCallActive] = useState(false);
  const autoCallActiveRef = useRef(false);
  const autoCallPaused = useRef(false);
  const autoCallTimeoutRef = useRef(null);

  useEffect(() => {
    autoCallActiveRef.current = autoCallActive;
  }, [autoCallActive]);

  const callNextNumber = useCallback(async () => {
    const remaining = getAllNumbers().filter(n => !calledNumbersRef.current.includes(n));
    if (remaining.length === 0) {
      setAutoCallActive(false);
      setIsCalling(false);
      return;
    }
    const idx = Math.floor(Math.random() * remaining.length);
    const next = remaining[idx];
    const updated = [...calledNumbersRef.current, next];
    calledNumbersRef.current = updated;
    setCalledNumbers(updated);
    console.log('Calling number:', next);
    // Play audio and wait for it to finish
    await playAudioForNumber(next);
    if (autoCallCancelledRef.current) return;
    // If auto-calling is still active and not paused, call the next number
    if (autoCallActiveRef.current && !autoCallPaused.current) {
      autoCallTimeoutRef.current = setTimeout(() => {
        callNextNumber();
      }, callInterval);
    }
  }, [callInterval]);

  // Play audio and return a promise that resolves when audio finishes
  const playAudioForNumber = (number) => {
    return new Promise((resolve) => {
      setAudioLoading(true);
      setAudioPlaying(false);
      const audio = new window.Audio(`/audio/${number}.mp3`);
      audioRef.current = audio;
      audio.oncanplaythrough = () => {
        setAudioLoading(false);
        setAudioPlaying(true);
        audio.play();
      };
      audio.onended = () => {
        setAudioPlaying(false);
        resolve();
      };
      audio.onerror = () => {
        setAudioLoading(false);
        setAudioPlaying(false);
        resolve();
      };
    });
  };

  const startAutoCalling = () => {
    if (autoCallActive) return;
    autoCallCancelledRef.current = false;
    setAutoCallActive(true);
    setIsCalling(true);
    autoCallPaused.current = false;
    callNextNumber();
  };

  const pauseAutoCalling = () => {
    autoCallPaused.current = true;
    setIsCalling(false);
    setAutoCallActive(false);
  };

  const resumeAutoCalling = () => {
    if (!autoCallActive && autoCallPaused.current) {
      setAutoCallActive(true);
      setIsCalling(true);
      autoCallPaused.current = false;
      callNextNumber();
    }
  };

  const stopAutoCalling = () => {
    autoCallPaused.current = false;
    setIsCalling(false);
    setAutoCallActive(false);
    if (autoCallTimeoutRef.current) {
      clearTimeout(autoCallTimeoutRef.current);
      autoCallTimeoutRef.current = null;
    }
    autoCallCancelledRef.current = true;
  };

  const handleManualCall = async () => {
    if (autoCallActive) {
      console.log('Manual call blocked: auto-calling is active');
      return;
    }
    await callNextNumber();
  };

  const handleStartGame = () => {
    setCalledNumbers([]);
    calledNumbersRef.current = [];
    stopAutoCalling();
    setIsPaused(false);
  };
  // Start auto-calling
  // Manual call
  // Stop interval on unmount
  useEffect(() => {
    return () => {
      // Stop all timers/intervals
      if (timerRef.current) clearInterval(timerRef.current);
      if (intervalRef.current) clearInterval(intervalRef.current);
      if (autoCallTimeoutRef.current) {
        clearTimeout(autoCallTimeoutRef.current);
        autoCallTimeoutRef.current = null;
      }
      // Stop audio
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.currentTime = 0;
      }
      // Stop auto-calling state
      setIsCalling(false);
      setIsAutoCalling(false);
      setAutoCallActive(false);
      autoCallActiveRef.current = false;
      autoCallPaused.current = false;
      autoCallCancelledRef.current = true;
      // Always clear called numbers from localStorage when leaving Cashier
      localStorage.removeItem('bingo_called_numbers');
    };
  }, [navigate]);
  // Audio playback effect (triggered by the latest called number)
  useEffect(() => {
    const latestNumber = calledNumbers[calledNumbers.length - 1];
    if (latestNumber && latestNumber !== prevNumberRef.current) {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.currentTime = 0;
      }
      setAudioLoading(true);
      setAudioPlaying(false);
      const audio = new window.Audio(`/audio/${latestNumber}.mp3`);
      audioRef.current = audio;
      audio.oncanplaythrough = () => {
        setAudioLoading(false);
        setAudioPlaying(true);
        audio.play();
      };
      audio.onended = () => setAudioPlaying(false);
      audio.onerror = () => setAudioLoading(false);
      prevNumberRef.current = latestNumber;
    }
    // eslint-disable-next-line
  }, [calledNumbers]);
  // Winner check logic
  const handleWinnerCheck = async () => {
    const num = parseInt(winnerInput, 10);
    if (isNaN(num) || num < 1 || num > 400) {
      setWinnerResult('Enter a valid card number (1-400)');
      setWinnerCard(null);
      setWinnerDialogOpen(false);
      setShowConfetti(false);
      setErrorDialogMsg('Enter a valid card number (1-400)');
      setErrorDialogOpen(true);
      return;
    }
    if (!registeredCards.includes(num)) {
      setWinnerResult('Not registered');
      setWinnerCard(null);
      setWinnerDialogOpen(false);
      setShowConfetti(false);
      setErrorDialogMsg('This card is not registered for the current game.');
      setErrorDialogOpen(true);
      return;
    }
    const card = await getBingoCard(num);
    setWinnerCard(card);
    const isWinner = checkWin(card, calledNumbers, winningPattern);
    setWinnerResult(isWinner ? 'WINNER!' : 'Not a winner');
    setWinnerDialogOpen(true);
    setShowConfetti(isWinner);
    // Play winner.mp3 if winner
    if (isWinner) {
      if (winnerAudioRef.current) {
        winnerAudioRef.current.pause();
        winnerAudioRef.current.currentTime = 0;
      }
      const audio = new window.Audio('/audio/winner.mp3');
      winnerAudioRef.current = audio;
      audio.play();
    }
  };
  // Winning amount calculation
  const totalBet = betAmount && registeredCards.length > 0 ? parseFloat(betAmount) * registeredCards.length : 0;
  const commission = totalBet * 0.15;
  const winningAmount = totalBet - commission;
  // Add a function to reset the game state
  const handleResetGame = () => {
    setCalledNumbers([]);
    setIsCalling(false);
    setIsAutoCalling(false);
    setIsPaused(false);
  };
  const handleNewGame = () => {
    setCalledNumbers([]);
    calledNumbersRef.current = [];
    setIsCalling(false);
    setIsAutoCalling(false);
    setAutoCallActive(false);
    setIsPaused(false);
    setWinnerInput('');
    setWinnerCard(null);
    setWinnerResult(null);
    setCardsData({});
    setRegisteredCards([]);
    setBetAmount(null);
    localStorage.removeItem('bingo_cards');
    localStorage.removeItem('bingo_called_numbers');
    navigate('/home');
  };
  const WINNING_PATTERN_LABELS = {
    one_line: 'One Line',
    two_line: 'Two Line',
    three_line: 'Three Line',
  };
  return (
    <Box sx={{
      minHeight: '100vh',
      bgcolor: '#f8f9fa',
      py: { xs: 2, md: 3 },
      overflowX: 'hidden'
    }}>
      <Container maxWidth="xl" sx={{ px: { xs: 2, sm: 3 } }}>      
        <Paper sx={{
          p: { xs: 2, sm: 3, md: 4 },
          borderRadius: 4,
          bgcolor: 'white',
          boxShadow: '0 4px 20px rgba(0,0,0,0.08)',
          border: '1px solid #e0e0e0',
          mb: { xs: 2, md: 3 }
        }}>
          {/* <Typography
            variant="h6"
            sx={{
              fontWeight: 700,
              color: '#333',
              mb: { xs: 2, md: 3 },
              fontSize: { xs: '1.1rem', sm: '1.25rem' }
            }}
          >
            Game Controls
          </Typography> */}

          <Grid container spacing={{ xs: 1.5, sm: 2 }} alignItems="center">
            <Grid item xs={6} sm={4} md={3} lg={2}>
              <Button
                fullWidth
                variant="contained"
                startIcon={<Refresh />}
                onClick={() => { handleStartGame(); window.location.reload(); }}
                disabled={autoCallActive}
                sx={{
                  borderRadius: 2,
                  fontWeight: 600,
                  py: { xs: 1, sm: 1.5 },
                  fontSize: { xs: '0.8rem', sm: '0.9rem' },
                  textTransform: 'none',
                  bgcolor: '#1976d2',
                  '&:hover': { bgcolor: '#1565c0' }
                }}
              >
                Reset Game
              </Button>
            </Grid>

            <Grid item xs={6} sm={4} md={3} lg={2}>
              <Button
                fullWidth
                variant="outlined"
                startIcon={<HomeIcon />}
                onClick={() => { handleNewGame(); window.location.reload(); }}
                sx={{
                  borderRadius: 2,
                  fontWeight: 600,
                  py: { xs: 1, sm: 1.5 },
                  fontSize: { xs: '0.8rem', sm: '0.9rem' },
                  textTransform: 'none',
                  color: '#ed6c02',
                  borderColor: '#ed6c02',
                  '&:hover': {
                    borderColor: '#d57c00',
                    bgcolor: 'rgba(237, 108, 2, 0.04)'
                  }
                }}
              >
                New Game
              </Button>
            </Grid>

            <Grid item xs={6} sm={4} md={3} lg={2}>
              <Button
                fullWidth
                variant="contained"
                startIcon={<PlayArrow />}
                onClick={startAutoCalling}
                disabled={autoCallActive || calledNumbers.length >= 75}
                sx={{
                  borderRadius: 2,
                  fontWeight: 600,
                  py: { xs: 1, sm: 1.5 },
                  fontSize: { xs: '0.8rem', sm: '0.9rem' },
                  textTransform: 'none',
                  bgcolor: '#4caf50',
                  '&:hover': { bgcolor: '#388e3c' }
                }}
              >
                Start Auto
              </Button>
            </Grid>

            <Grid item xs={6} sm={4} md={3} lg={2}>
              <Button
                fullWidth
                variant="contained"
                startIcon={<Pause />}
                onClick={pauseAutoCalling}
                disabled={!autoCallActive}
                sx={{
                  borderRadius: 2,
                  fontWeight: 600,
                  py: { xs: 1, sm: 1.5 },
                  fontSize: { xs: '0.8rem', sm: '0.9rem' },
                  textTransform: 'none',
                  bgcolor: '#ff9800',
                  '&:hover': { bgcolor: '#f57c00' }
                }}
              >
                Pause
              </Button>
            </Grid>

            <Grid item xs={6} sm={4} md={3} lg={2}>
              <Button
                fullWidth
                variant="contained"
                startIcon={<PlayArrow />}
                onClick={resumeAutoCalling}
                disabled={autoCallActive || !autoCallPaused.current}
                sx={{
                  borderRadius: 2,
                  fontWeight: 600,
                  py: { xs: 1, sm: 1.5 },
                  fontSize: { xs: '0.8rem', sm: '0.9rem' },
                  textTransform: 'none',
                  bgcolor: '#2196f3',
                  '&:hover': { bgcolor: '#1976d2' }
                }}
              >
                Resume
              </Button>
            </Grid>

            <Grid item xs={6} sm={4} md={3} lg={2}>
              <Button
                fullWidth
                variant="contained"
                startIcon={<Stop />}
                onClick={stopAutoCalling}
                disabled={!autoCallActive && !autoCallPaused.current}
                sx={{
                  borderRadius: 2,
                  fontWeight: 600,
                  py: { xs: 1, sm: 1.5 },
                  fontSize: { xs: '0.8rem', sm: '0.9rem' },
                  textTransform: 'none',
                  bgcolor: '#f44336',
                  '&:hover': { bgcolor: '#d32f2f' }
                }}
              >
                Stop
              </Button>
            </Grid>

            <Grid item xs={12} sm={6} md={4} lg={3}>
              <Button
                fullWidth
                variant="outlined"
                onClick={handleManualCall}
                disabled={autoCallActive || calledNumbers.length >= 75}
                sx={{
                  borderRadius: 2,
                  fontWeight: 600,
                  py: { xs: 1, sm: 1.5 },
                  fontSize: { xs: '0.8rem', sm: '0.9rem' },
                  textTransform: 'none',
                  color: '#666',
                  borderColor: '#e0e0e0',
                  '&:hover': {
                    borderColor: '#1976d2',
                    color: '#1976d2',
                    bgcolor: 'rgba(25, 118, 210, 0.04)'
                  }
                }}
              >
                Call Next (Manual)
              </Button>
            </Grid>

            <Grid item xs={12} sm={6} md={4} lg={3}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <Speed sx={{ color: '#666', fontSize: 20 }} />
                <TextField
                  select
                  label="Speed"
                  value={callInterval}
                  onChange={e => setCallInterval(Number(e.target.value))}
                  SelectProps={{ native: true }}
                  size="small"
                  disabled={autoCallActive}
                  sx={{
                    minWidth: 100,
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
                      }
                    }
                  }}
                >
                  {SPEED_OPTIONS.map(opt => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                  ))}
                </TextField>
              </Box>
            </Grid>
          </Grid>
        </Paper>
        <Box sx={{ width: '100%', display: 'flex', flexDirection: { xs: 'column', md: 'row' }, gap: 2, my: 2 }}>
          <Box sx={{ width: { xs: '100%', md: '22%' }, minWidth: 180, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', bgcolor: '#fffde7', borderRadius: 4, boxShadow: 6, border: '4px solid #ffb300', p: 2, mb: { xs: 2, md: 0 } }}>
            <Box
              sx={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: { xs: '32vw', sm: '18vw', md: '12vw' },
                height: { xs: '32vw', sm: '18vw', md: '12vw' },
                maxWidth: 180,
                maxHeight: 180,
                minWidth: 100,
                minHeight: 100,
                border: '2px solid #ffb300',
                borderRadius: '50%',
                background: '#fff',
                mb: 2,
              }}
            >
              <Typography
                variant="h1"
                sx={{
                  fontSize: { xs: '13vw', sm: '9vw', md: '7vw' },
                  fontWeight: 900,
                  color: '#ff6f00',
                  textShadow: '2px 4px 12px #ffecb3',
                  letterSpacing: 2,
                  lineHeight: 1.1,
                  wordBreak: 'break-word',
                  overflowWrap: 'break-word',
                  width: '100%',
                  textAlign: 'center',
                }}
              >
                {calledNumbers.length > 0 ? calledNumbers[calledNumbers.length - 1] : '--'}
              </Typography>
            </Box>
            {calledNumbers.length > 0 && (
                <Typography variant="h5" color="primary" sx={{ fontWeight: 700, letterSpacing: 1, mb: 1, textAlign: 'center' }}>
                  Current Number
                </Typography>
              )}
            {calledNumbers.length > 0 && (
              <Box sx={{ width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', mt: 1 }}>
                <Typography variant="subtitle1" color="text.secondary" sx={{ textAlign: 'center', mb: 0.5 }}>Total called: {calledNumbers.length} / 75</Typography>
                <Box sx={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'center', width: '100%' }}>
                  <Typography variant="subtitle2" color="success.main" sx={{ fontWeight: 700, fontSize: 16, mr: 1, textAlign: 'center' }}>
                    Win :
                  </Typography>
                  <Typography variant="h3" color="success.main" sx={{ fontWeight: 900, fontSize: { xs: 24, sm: 28, md: 34 }, lineHeight: 1, mr: 1, textAlign: 'center' }}>
                    {winningAmount.toFixed(2)}
                  </Typography>
                  <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 500, fontSize: 15, mb: 0.5, textAlign: 'center' }}>
                    Birr
                  </Typography>
                </Box>
              </Box>
            )}
          </Box>
          <Box sx={{ width: { xs: '100%', md: '100%' }, minWidth: 900, bgcolor: '#fff', borderRadius: 4, boxShadow: 2, p: 2, minHeight: 300 }}>
            <Typography variant="h6" color="text.secondary" sx={{ mb: 2 }}>Called Numbers:</Typography>
            {[
              { letter: 'B', range: [1, 15] },
              { letter: 'I', range: [16, 30] },
              { letter: 'N', range: [31, 45] },
              { letter: 'G', range: [46, 60] },
              { letter: 'O', range: [61, 75] },
            ].map(({ letter, range }) => (
              <Box key={letter} sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                <Typography variant="subtitle1" fontWeight={700} color="primary.main" sx={{ width: 32, minWidth: 32, textAlign: 'center', mr: 1 }}>{letter}</Typography>
                <Box sx={{ display: 'flex', flexWrap: 'nowrap', gap: 1.2 }}>
                  {Array.from({ length: range[1] - range[0] + 1 }, (_, i) => range[0] + i).map(n => (
                    <Chip
                      key={n}
                      label={n}
                      color={calledNumbers.includes(n) ? 'success' : 'default'}
                      sx={{
                        width: 56,
                        height: 56,
                        justifyContent: 'center',
                        alignItems: 'center',
                        display: 'flex',
                        fontWeight: 700,
                        fontSize: 24,
                        borderRadius: '50%',
                        boxShadow: calledNumbers.includes(n) ? 4 : 1,
                        transition: 'box-shadow 0.2s',
                        backgroundColor: calledNumbers.includes(n) ? '#43a047' : '#fff',
                        color: calledNumbers.includes(n) ? '#fff' : '#333',
                        border: calledNumbers.includes(n) ? '2px solid #388e3c' : '1px solid #ccc',
                        p: 0,
                      }}
                    />
                  ))}
                </Box>
              </Box>
            ))}
          </Box>
        </Box>

        <Stack direction="row" alignItems="center" spacing={2} sx={{ mb: 2 }}>
          <CasinoIcon sx={{ fontSize: 40, color: 'primary.main' }} />
          <Typography variant="h6" fontWeight={700} color="primary.main" sx={{ fontSize: 20 }}>Cashier Control Panel</Typography>
        </Stack>
        <Divider sx={{ mb: 3 }} />
        <Box sx={{ width: '100%', display: 'flex', flexDirection: { xs: 'column', md: 'row' }, gap: 2, mb: 4 }}>
          <Box sx={{ flex: 2, bgcolor: '#fff', borderRadius: 4, boxShadow: 2, p: 2, minWidth: 220 }}>
            <Typography variant="subtitle1" color="text.secondary" sx={{ fontSize: 16 }}>Registered Carttelas:</Typography>
            {loadingCards ? <CircularProgress sx={{ m: 2 }} /> : (
              <Grid container spacing={2}>
                {registeredCards.map(num => (
                  <Grid item xs={12} sm={6} md={4} lg={3} key={num}>
                    <Card sx={{ bgcolor: '#212121', color: '#fff', p: 0.5, borderRadius: 2, textAlign: 'center', fontWeight: 'bold', fontSize: 12, boxShadow: 3, mb: 1, width: 80, mx: 'auto' }}>
                      Carttela - {num}
                    </Card>
                  </Grid>
                ))}
              </Grid>
            )}
          </Box>
          <Box sx={{ flex: 1, bgcolor: '#fff', borderRadius: 4, boxShadow: 2, p: 2, minWidth: 220 }}>
            <Typography variant="subtitle1" color="text.secondary" sx={{ fontSize: 16 }}>Winner Check</Typography>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems="center" sx={{ mt: 1 }}>
              <TextField
                label="Enter Card Number"
                value={winnerInput}
                onChange={e => setWinnerInput(e.target.value.replace(/[^0-9]/g, ''))}
                type="number"
                InputProps={{ inputProps: { min: 1, max: 400 } }}
                sx={{ width: 200, borderRadius: 2 }}
              />
              <Button variant="contained" color="primary" onClick={handleWinnerCheck} sx={{ borderRadius: 2, fontWeight: 600, fontSize: 14 }}>
                Check Winner
              </Button>
            </Stack>
          </Box>
        </Box>
       
        <Dialog open={winnerDialogOpen} onClose={() => { setWinnerDialogOpen(false); setShowConfetti(false); if (winnerAudioRef.current) { winnerAudioRef.current.pause(); winnerAudioRef.current.currentTime = 0; } }} maxWidth="xs" fullWidth PaperProps={{ sx: { borderRadius: 4, overflow: 'visible', background: winnerResult === 'WINNER!' ? 'linear-gradient(135deg, #fffbe7 0%, #ffe082 100%)' : '#fff', maxHeight: 600 } }}>
          {showConfetti && (
            <Box sx={{ position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh', zIndex: 1400, pointerEvents: 'none' }}>
              <Confetti
                width={window.innerWidth}
                height={window.innerHeight}
                numberOfPieces={500}
                recycle={false}
                gravity={0.35}
                initialVelocityY={30}
                confettiSource={{ x: 0, y: 0, w: window.innerWidth, h: 0 }}
                confettiColors={["#FFD700", "#FFB300", "#43a047", "#1976d2", "#fffde7"]}
                drawShape={drawBigConfetti}
              />
            </Box>
          )}
          <DialogContent sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: 320, position: 'relative', animation: `${fadeIn} 0.5s`, overflow: 'visible' }}>
            {showConfetti && <Confetti width={window.innerWidth} height={window.innerHeight} numberOfPieces={250} recycle={false} gravity={0.25} initialVelocityY={20} />}
            {winnerResult === 'WINNER!' && (
              <EmojiEventsIcon sx={{ fontSize: 64, color: '#ffb300', mb: 1, mt: -2, filter: 'drop-shadow(0 4px 12px #ffecb3)' }} />
            )}
            <Typography variant="h3" color={winnerResult === 'WINNER!' ? 'success.main' : 'error'} sx={{ mb: 2, fontWeight: 900, textAlign: 'center', letterSpacing: 2, textShadow: winnerResult === 'WINNER!' ? '0 2px 12px #ffe082' : 'none' }}>
              {winnerResult}
            </Typography>
            {winnerCard && (
              <Box sx={{ mt: 2, animation: winnerResult === 'WINNER!' ? `${fadeIn} 0.7s` : 'none', boxShadow: winnerResult === 'WINNER!' ? 6 : 1, borderRadius: 3, bgcolor: winnerResult === 'WINNER!' ? '#fffde7' : 'transparent', p: 2, minWidth: 280 }}>
                <Typography variant="subtitle1" sx={{ textAlign: 'center', fontWeight: 700, color: 'primary.main', mb: 1, fontSize: 18 }}>
                  Carttela - {winnerInput}
                </Typography>
                <Box sx={{ display: 'flex', justifyContent: 'center', mb: 1, gap: 1 }}>
                  {['B', 'I', 'N', 'G', 'O'].map((letter) => (
                    <Box key={letter} sx={{
                      width: 38, height: 38, borderRadius: '50%', bgcolor: '#1976d2', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: 22, boxShadow: 3, mx: 0.5
                    }}>{letter}</Box>
                  ))}
                </Box>
                <BingoCard card={winnerCard} calledNumbers={calledNumbers} highlightWin={winnerResult === 'WINNER!'} winningLines={winnerResult === 'WINNER!' ? getWinningLines(winnerCard, calledNumbers, winningPattern) : []} />
              </Box>
            )}
          </DialogContent>
          <DialogActions sx={{ justifyContent: 'center', pb: 2 }}>
            <Button onClick={() => { setWinnerDialogOpen(false); setShowConfetti(false); }} variant="contained" color="primary" sx={{ fontWeight: 700, px: 4, py: 1, borderRadius: 3 }}>
              Close
            </Button>
          </DialogActions>
        </Dialog>
        <Dialog open={errorDialogOpen} onClose={() => setErrorDialogOpen(false)} maxWidth="xs" fullWidth>
          <DialogContent sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: 120 }}>
            <Typography variant="h5" color="error" sx={{ mb: 2, fontWeight: 700, textAlign: 'center' }}>
              {errorDialogMsg}
            </Typography>
          </DialogContent>
          <DialogActions sx={{ justifyContent: 'center' }}>
            <Button onClick={() => setErrorDialogOpen(false)} variant="contained" color="primary">Close</Button>
          </DialogActions>
        </Dialog>
        <Box component="footer" sx={{ width: '100%', py: 2, bgcolor: '#f5f5f5', textAlign: 'center', mt: 2, fontSize: 16, color: 'text.secondary' }}>
          All rights reserved. Contact: +251993676861
        </Box>

      </Container>
    </Box>
  );
}
