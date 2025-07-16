import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Box, Typography, Button, Stack, Grid, Chip, TextField, Paper, CircularProgress, Card, CardContent, Divider } from '@mui/material';
import { useLocation, useNavigate } from 'react-router-dom';
import { getBingoCard } from '../utils';
import CasinoIcon from '@mui/icons-material/Casino';
import VolumeUpIcon from '@mui/icons-material/VolumeUp';

function getAllNumbers() {
  return Array.from({ length: 75 }, (_, i) => i + 1);
}

function checkWin(card, calledNumbers) {
  if (!card) return false;
  const marked = card.map(row => row.map(num => num === 0 || calledNumbers.includes(num)));
  for (let r = 0; r < 5; r++) if (marked[r].every(Boolean)) return true;
  for (let c = 0; c < 5; c++) if (marked.every(row => row[c])) return true;
  if ([0,1,2,3,4].every(i => marked[i][i])) return true;
  if ([0,1,2,3,4].every(i => marked[i][4-i])) return true;
  return false;
}

function BingoCard({ card, calledNumbers, highlightWin }) {
  if (!card) return null;
  const marked = card.map(row => row.map(num => num === 0 || calledNumbers.includes(num)));
  return (
    <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 1, width: 260, m: '0 auto', boxShadow: highlightWin ? 6 : 1, border: highlightWin ? '3px solid #43a047' : '1px solid #ccc', borderRadius: 2, bgcolor: highlightWin ? '#e8f5e9' : 'white' }}>
      {card.map((row, r) =>
        row.map((num, c) => {
          const isFree = r === 2 && c === 2;
          const isMarked = marked[r][c];
          return (
            <Paper
              key={`${r}-${c}`}
              sx={{
                height: 40,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                bgcolor: isFree ? 'error.main' : isMarked ? '#a5d6a7' : 'background.paper',
                color: isFree ? 'white' : 'text.primary',
                fontWeight: isFree ? 'bold' : 'normal',
                border: isMarked ? '2px solid #43a047' : '1px solid #ccc',
                fontSize: 16,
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

export default function Cashier() {
  const location = useLocation();
  const navigate = useNavigate();
  const [registeredCards, setRegisteredCards] = useState(() => location.state?.cards || []);
  const [betAmount, setBetAmount] = useState(() => location.state?.betAmount || null);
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
      }
    }
    if (registeredCards.length > 0) loadAll();
    else setCardsData({});
    return () => { cancelled = true; };
  }, [registeredCards]);

  // Remove intervalRef and setInterval-based auto-calling
  // Use audio-synchronized auto-calling
  const [autoCallActive, setAutoCallActive] = useState(false);
  const autoCallActiveRef = useRef(false);
  const autoCallPaused = useRef(false);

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
    // If auto-calling is still active and not paused, call the next number
    if (autoCallActiveRef.current && !autoCallPaused.current) {
      setTimeout(() => {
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
      // Optionally clear called numbers from localStorage (uncomment if you want a true reset)
      // localStorage.removeItem('bingo_called_numbers');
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
      return;
    }
    const card = await getBingoCard(num);
    setWinnerCard(card);
    setWinnerResult(checkWin(card, calledNumbers) ? 'WINNER!' : 'Not a winner');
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
    // Optionally clear called numbers from localStorage
    // localStorage.removeItem('bingo_called_numbers');
    navigate('/home');
  };
  return (
    <Box sx={{ minHeight: '100vh', bgcolor: 'linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%)', py: 0 }}>
      <Card sx={{ width: '96vw', maxWidth: 1200, mx: 'auto', boxShadow: 8, borderRadius: 4, p: 2, mb: 4 }}>
      <Card sx={{ width: '96vw', maxWidth: 1200, mx: 'auto', boxShadow: 8, borderRadius: 4, p: 2, mb: 4 }}>
        <CardContent>
          <Stack direction="row" alignItems="center" spacing={2} sx={{ mb: 2 }}>
            <CasinoIcon sx={{ fontSize: 40, color: 'primary.main' }} />
            <Typography variant="h4" fontWeight={700} color="primary.main">Cashier Control Panel</Typography>
          </Stack>
          <Divider sx={{ mb: 3 }} />
          {/* Prize Calculation */}
          {betAmount && registeredCards.length > 0 && (
            <Card sx={{ mb: 4, bgcolor: '#f9fafb', borderRadius: 3, boxShadow: 2, p: 3, maxWidth: 400, mx: 'auto' }}>
              <Typography variant="h5" sx={{ fontWeight: 'bold', color: 'primary.main', mb: 1 }}>
                Prize Calculation
              </Typography>
              <Typography variant="subtitle1" sx={{ fontSize: 20, mb: 1 }}>
                Total Bet: <b>{totalBet.toFixed(2)}</b>
              </Typography>
              <Typography variant="subtitle1" sx={{ fontSize: 20, color: 'error.main', mb: 1 }}>
                Commission (15%): <b>-{commission.toFixed(2)}</b>
              </Typography>
              <Typography variant="subtitle1" sx={{ fontSize: 22, color: 'success.main', fontWeight: 'bold', mt: 2 }}>
                Winning Amount: <b>{winningAmount.toFixed(2)}</b>
              </Typography>
            </Card>
          )}
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems="center" sx={{ mb: 2, flexWrap: 'wrap' }}>
            <Button variant="contained" color="primary" onClick={handleStartGame} disabled={autoCallActive} sx={{ borderRadius: 2, fontWeight: 600, minWidth: 140 }}>
              Start Game
            </Button>
            <Button variant="outlined" color="warning" onClick={handleNewGame} sx={{ borderRadius: 2, fontWeight: 600, minWidth: 140 }}>
              New Game
            </Button>
            <Button variant="contained" color="success" onClick={startAutoCalling} disabled={autoCallActive || calledNumbers.length >= 75} sx={{ borderRadius: 2, fontWeight: 600, minWidth: 140 }}>
              Start Auto Call
            </Button>
            <Button variant="contained" color="warning" onClick={pauseAutoCalling} disabled={!autoCallActive} sx={{ borderRadius: 2, fontWeight: 600, minWidth: 140 }}>
              Pause
            </Button>
            <Button variant="contained" color="info" onClick={resumeAutoCalling} disabled={autoCallActive || !autoCallPaused.current} sx={{ borderRadius: 2, fontWeight: 600, minWidth: 140 }}>
              Resume
            </Button>
            <Button variant="contained" color="error" onClick={stopAutoCalling} disabled={!autoCallActive && !autoCallPaused.current} sx={{ borderRadius: 2, fontWeight: 600, minWidth: 140 }}>
              Stop
            </Button>
            <Button variant="outlined" color="secondary" onClick={handleManualCall} disabled={autoCallActive || calledNumbers.length >= 75} sx={{ borderRadius: 2, fontWeight: 600, minWidth: 140 }}>
              Call Next (Manual)
            </Button>
            <TextField
              select
              label="Speed"
              value={callInterval}
              onChange={e => setCallInterval(Number(e.target.value))}
              SelectProps={{ native: true }}
              sx={{ width: 120, borderRadius: 2, mt: 2 }} // Added margin top
              disabled={autoCallActive}
            >
              {SPEED_OPTIONS.map(opt => (
                <option key={opt.value} value={opt.value}>{opt.label}</option>
              ))}
            </TextField>
            {audioLoading && <CircularProgress color="inherit" size={24} sx={{ ml: 2 }} />}
            {audioPlaying && !audioLoading && <VolumeUpIcon color="success" sx={{ ml: 2, fontSize: 32 }} />}
          </Stack>
          {/* --- CALLED NUMBER BIG DISPLAY (below buttons) --- */}
          <Box sx={{
            width: '90%',
            maxWidth: 1200,
            height: '60vh',
            minHeight: 300,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexDirection: 'column',
            my: 4,
            bgcolor: '#fffde7',
            borderRadius: 4,
            boxShadow: 6,
            border: '4px solid #ffb300',
            mx: 'auto',
            overflow: 'hidden',
          }}>
            <Typography
              variant="h1"
              sx={{
                fontSize: { xs: '13vw', sm: '9vw', md: '7vw' },
                fontWeight: 900,
                color: '#ff6f00',
                textShadow: '2px 4px 12px #ffecb3',
                mb: calledNumbers.length > 0 ? 2 : 0,
                letterSpacing: 2,
                lineHeight: 1.1,
                wordBreak: 'break-word',
                overflowWrap: 'break-word',
                width: '100%',
                textAlign: 'center',
              }}
            >
              {calledNumbers.length > 0 ? `${getBingoLetter(calledNumbers[calledNumbers.length - 1])}-${calledNumbers[calledNumbers.length - 1]}` : '--'}
            </Typography>
            {calledNumbers.length > 0 && (
              <Typography variant="h5" color="primary" sx={{ fontWeight: 700, letterSpacing: 1, mb: 1 }}>
                Current Number
              </Typography>
            )}
            {calledNumbers.length > 0 && (
              <Typography variant="subtitle1" color="text.secondary">Total called: {calledNumbers.length} / 75</Typography>
            )}
          </Box>
          {/* --- END CALLED NUMBER BIG DISPLAY --- */}
          <Box sx={{ mb: 4 }}>
            <Typography variant="h6" color="text.secondary">Called Numbers:</Typography>
            <Grid container spacing={1} sx={{ mt: 1 }}>
              {getAllNumbers().map(n => (
                <Grid item xs={2} sm={1} key={n}>
                  <Chip
                    label={n}
                    color={calledNumbers.includes(n) ? 'success' : 'default'}
                    sx={{
                      width: 56,
                      height: 56,
                      justifyContent: 'center',
                      alignItems: 'center',
                      display: 'flex',
                      fontWeight: 700,
                      fontSize: 22,
                      borderRadius: '50%',
                      boxShadow: calledNumbers.includes(n) ? 4 : 1,
                      transition: 'box-shadow 0.2s',
                      backgroundColor: calledNumbers.includes(n) ? '#43a047' : '#fff',
                      color: calledNumbers.includes(n) ? '#fff' : '#333',
                      border: calledNumbers.includes(n) ? '2px solid #388e3c' : '1px solid #ccc',
                      p: 0,
                    }}
                  />
                </Grid>
              ))}
            </Grid>
          </Box>
          <Box sx={{ mb: 4 }}>
            <Typography variant="h6" color="text.secondary">Registered Cards:</Typography>
            {loadingCards ? <CircularProgress sx={{ m: 2 }} /> : (
              <Grid container spacing={2}>
                {registeredCards.map(num => (
                  <Grid item xs={12} sm={6} md={4} lg={3} key={num}>
                    <Card sx={{ bgcolor: '#212121', color: '#fff', p: 3, borderRadius: 2, textAlign: 'center', fontWeight: 'bold', fontSize: 28, boxShadow: 3, mb: 2 }}>
                      Card #{num}
                    </Card>
                  </Grid>
                ))}
              </Grid>
            )}
            {betAmount !== null && (
              <Typography variant="subtitle1" sx={{ mt: 2, color: 'primary.main', fontWeight: 'bold' }}>
                Bet Amount: {betAmount}
              </Typography>
            )}
          </Box>
          <Box sx={{ mb: 4 }}>
            <Typography variant="h6" color="text.secondary">Winner Check</Typography>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems="center" sx={{ mt: 1 }}>
              <TextField
                label="Enter Card Number"
                value={winnerInput}
                onChange={e => setWinnerInput(e.target.value.replace(/[^0-9]/g, ''))}
                type="number"
                InputProps={{ inputProps: { min: 1, max: 400 } }}
                sx={{ width: 200, borderRadius: 2 }}
              />
              <Button variant="contained" color="primary" onClick={handleWinnerCheck} sx={{ borderRadius: 2, fontWeight: 600 }}>
                Check Winner
              </Button>
            </Stack>
            {winnerResult && <Typography sx={{ mt: 2 }} color={winnerResult === 'WINNER!' ? 'success.main' : 'error'}>{winnerResult}</Typography>}
            {winnerCard && (
              <Box sx={{ mt: 2 }}>
                <BingoCard card={winnerCard} calledNumbers={calledNumbers} highlightWin={winnerResult === 'WINNER!'} />
              </Box>
            )}
          </Box>
        </CardContent>
      </Card>
      <Box component="footer" sx={{ width: '100%', py: 2, bgcolor: '#f5f5f5', textAlign: 'center', mt: 2, fontSize: 16, color: 'text.secondary' }}>
        All rights reserved. Contact: +251993676861
      </Box>
    </Box>
  );
} 
