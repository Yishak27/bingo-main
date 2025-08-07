import React, { useState, useEffect } from 'react';
import { Box, Typography, TextField, Button, Chip, Stack, Paper, Grid, Container, useTheme, useMediaQuery } from '@mui/material';
import { useNavigate } from 'react-router-dom';
import { getBingoCard } from '../utils';
import Swal from 'sweetalert2';
import CasinoIcon from '@mui/icons-material/Casino';
import IconButton from '@mui/material/IconButton';
import CloseIcon from '@mui/icons-material/Close';
import { MenuItem, Select, InputLabel, FormControl } from '@mui/material';
import { addCommission, syncCommissions } from '../services/commissionService';
import { PlayArrow, Add, Visibility, Settings } from '@mui/icons-material';

const WINNING_PATTERNS = [
  { value: 'one_line', label: 'One Line' },
  { value: 'two_line', label: 'Two Line' },
  { value: 'three_line', label: 'Three Line' },
];

function BingoCard({ card, isMobile = false }) {
  if (!card) return null;
  const cardSize = isMobile ? 220 : 280;
  const cellSize = isMobile ? 35 : 45;

  return (
    <Box sx={{
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      p: 2,
      bgcolor: 'white',
      borderRadius: 3,
      boxShadow: '0 8px 25px rgba(0,0,0,0.1)',
      border: '1px solid #e0e0e0'
    }}>
      {/* BINGO Letters Header */}
      <Box sx={{
        display: 'grid',
        gridTemplateColumns: 'repeat(5, 1fr)',
        width: cardSize,
        mb: 2,
        gap: 1
      }}>
        {['B', 'I', 'N', 'G', 'O'].map((letter) => (
          <Box
            key={letter}
            sx={{
              textAlign: 'center',
              fontWeight: 800,
              fontSize: isMobile ? 18 : 24,
              color: '#1976d2',
              letterSpacing: 1,
              py: 1,
              bgcolor: '#f8f9fa',
              borderRadius: 2,
              border: '2px solid #1976d2'
            }}
          >
            {letter}
          </Box>
        ))}
      </Box>

      {/* Bingo Grid */}
      <Box sx={{
        display: 'grid',
        gridTemplateColumns: 'repeat(5, 1fr)',
        gap: 1,
        width: cardSize,
        p: 2,
        bgcolor: '#f8f9fa',
        borderRadius: 2,
        border: '2px solid #e0e0e0'
      }}>
        {card.map((row, r) =>
          row.map((num, c) => {
            const isFree = r === 2 && c === 2;
            return (
              <Paper
                key={`${r}-${c}`}
                sx={{
                  height: cellSize,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  bgcolor: isFree ? '#4caf50' : 'white',
                  color: isFree ? 'white' : '#333',
                  fontWeight: isFree ? 800 : 600,
                  fontSize: isMobile ? 12 : 14,
                  borderRadius: 1.5,
                  border: isFree ? '2px solid #388e3c' : '1px solid #ddd',
                  transition: 'all 0.2s ease',
                  cursor: 'default',
                  '&:hover': {
                    transform: isFree ? 'none' : 'scale(1.05)',
                    boxShadow: isFree ? 'none' : '0 4px 12px rgba(0,0,0,0.15)'
                  }
                }}
                elevation={isFree ? 3 : 1}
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
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  // const isSmallMobile = useMediaQuery(theme.breakpoints.down('sm'));

  // Load bet amount from localStorage on mount
  useEffect(() => {
    const savedBet = localStorage.getItem('bingo_bet_amount');
    if (savedBet) setBetAmount(savedBet);
  }, []);

  // Save bet amount to localStorage when changed
  useEffect(() => {
    if (betAmount) localStorage.setItem('bingo_bet_amount', betAmount);
  }, [betAmount]);

  const isBetValid = betAmount && !isNaN(parseFloat(betAmount)) && parseFloat(betAmount) > 0;

  // Only lock bet amount after the first card is added
  const [betLocked, setBetLocked] = useState(false);
  const [winningPattern, setWinningPattern] = useState(WINNING_PATTERNS[0].value);

  // Winning amount calculation
  const totalBet = isBetValid ? parseFloat(betAmount) * cards.length : 0;
  const commission = totalBet * 0.15;
  const winningAmount = totalBet - commission;

  // Get latest called number from localStorage
  // let latestCalledNumber = 0;
  // try {
  //   const calledNumbers = JSON.parse(localStorage.getItem('bingo_called_numbers')) || [];
  //   // if (calledNumbers.length > 0)
  //     // latestCalledNumber = calledNumbers[calledNumbers.length - 1];
  // } catch (er) {
  //   console.log('err', er);
  // }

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

  const handleStartGame = async () => {
    if (!betAmount || isNaN(parseFloat(betAmount)) || parseFloat(betAmount) <= 0) {
      Swal.fire({
        icon: 'warning',
        title: 'Bet Amount Required',
        text: 'Please enter a valid bet amount before starting the game.',
        confirmButtonColor: '#3085d6',
      });
      return;
    }

    try {
      addCommission({ amount: commission, percentage: 15 });
      await syncCommissions(); // ensures sync if online
    } catch (e) {
      console.error("❌ Commission sync failed:", e.message);
    }

    navigate('/cashier', {
      state: {
        cards,
        betAmount: parseFloat(betAmount),
        winningPattern,
      },
    });
  };



  return (
    <Box sx={{
      minHeight: '100vh',
      bgcolor: '#f8f9fa',
      py: { xs: 2, md: 4 },
      overflowX: 'hidden'
    }}>
      <Container maxWidth="lg" sx={{ px: { xs: 2, sm: 3 } }}>
        <Box sx={{
          textAlign: 'center',
          mb: { xs: 3, md: 4 },
          pt: { xs: 2, md: 3 }
        }}>
          <Box sx={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            mb: { xs: 2, md: 3 },
            flexDirection: { xs: 'column', sm: 'row' },
            gap: { xs: 1.5, sm: 2 }
          }}>
            <Box sx={{
              width: { xs: 45, sm: 55, md: 65 },
              height: { xs: 45, sm: 55, md: 65 },
              bgcolor: '#1976d2',
              borderRadius: 3,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 4px 15px rgba(25, 118, 210, 0.3)'
            }}>
              <CasinoIcon sx={{
                fontSize: { xs: 28, sm: 35, md: 42 },
                color: 'white'
              }} />
            </Box>
            <Typography
              variant={isMobile ? "h4" : "h3"}
              sx={{
                fontWeight: 800,
                color: '#1976d2',
                letterSpacing: '-0.5px',
                fontSize: { xs: '1.75rem', sm: '2.5rem', md: '3rem' }
              }}
            >
              KBZ Bingo
            </Typography>
          </Box>
          <Typography
            variant={isMobile ? "body1" : "h6"}
            sx={{
              color: '#666',
              fontWeight: 400,
              maxWidth: { xs: '100%', sm: 500, md: 600 },
              mx: 'auto',
              fontSize: { xs: '1rem', sm: '1.1rem', md: '1.25rem' },
              px: { xs: 1, sm: 0 }
            }}
          >
            Register your carttelas and start playing bingo with friends
          </Typography>
        </Box>

        <Grid container spacing={{ xs: 2, md: 3 }} justifyContent="center">
          <Grid item xs={12} lg={8} xl={7}>
            <Paper sx={{
              p: { xs: 3, sm: 4, md: 3 },
              borderRadius: 4,
              bgcolor: 'white',
              boxShadow: '0 4px 20px rgba(0,0,0,0.08)',
              border: '1px solid #e0e0e0'
            }}>
              <Box sx={{
                mb: { xs: 4, md: 5 },
                pb: { xs: 3, md: 4 },
                borderBottom: '1px solid #f0f0f0'
              }}>
                <Box sx={{
                  display: 'flex',
                  alignItems: 'center',
                  mb: { xs: 3, md: 4 },
                  pb: 1,
                  borderBottom: '2px solid #f8f9fa'
                }}>
                  {/* <Box sx={{
                    width: { xs: 36, sm: 40 },
                    height: { xs: 36, sm: 40 },
                    bgcolor: '#1976d2',
                    borderRadius: 2,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    mr: { xs: 2, sm: 3 }
                  }}>
                    <Settings sx={{
                      fontSize: { xs: 20, sm: 24 },
                      color: 'white'
                    }} />
                  </Box> */}
                  <Box>
                    <Typography
                      variant={isMobile ? "h6" : "h5"}
                      sx={{
                        fontWeight: 700,
                        color: '#333',
                        fontSize: { xs: '1.1rem', sm: '1.25rem', md: '1.5rem' },
                        lineHeight: 1.2,
                        mb: 0.5
                      }}
                    >
                      Game Settings
                    </Typography>
                    <Typography
                      variant="body2"
                      sx={{
                        color: '#666',
                        fontSize: { xs: '0.8rem', sm: '0.875rem' }
                      }}
                    >
                      Configure your game preferences
                    </Typography>
                  </Box>
                </Box>

                <Grid spacing={{ xs: 6, sm: 6, md:6 }}>
                  <Grid item xs={12} sm={12} md={12}>
                    <Box sx={{ mb: 1 }}>
                      <Typography
                        variant="body2"
                        sx={{
                          fontWeight: 600,
                          color: '#333',
                          mb: 1,
                          fontSize: { xs: '0.875rem', sm: '0.9rem' }
                        }}
                      >
                        Winning Pattern
                      </Typography>
                    </Box>
                    <FormControl fullWidth>
                      <Select
                        value={winningPattern}
                        onChange={e => setWinningPattern(e.target.value)}
                        displayEmpty
                        sx={{
                          borderRadius: 2,
                          bgcolor: '#f8f9fa',
                          '& .MuiOutlinedInput-notchedOutline': {
                            borderColor: '#e0e0e0',
                          },
                          '&:hover .MuiOutlinedInput-notchedOutline': {
                            borderColor: '#1976d2',
                          },
                          '&.Mui-focused .MuiOutlinedInput-notchedOutline': {
                            borderColor: '#1976d2',
                            borderWidth: 2,
                          },
                          '& .MuiSelect-select': {
                            py: { xs: 1.5, sm: 2 },
                            fontSize: { xs: '0.9rem', sm: '1rem' },
                            fontWeight: 500
                          }
                        }}
                      >
                        {WINNING_PATTERNS.map(opt => (
                          <MenuItem
                            key={opt.value}
                            value={opt.value}
                            sx={{
                              fontSize: { xs: '0.9rem', sm: '1rem' },
                              py: 1.5,
                              '&:hover': {
                                bgcolor: 'rgba(25, 118, 210, 0.08)'
                              }
                            }}
                          >
                            {opt.label}
                          </MenuItem>
                        ))}
                      </Select>
                    </FormControl>
                  </Grid>
                </Grid>
              </Box>

              <Box sx={{
                mb: { xs: 4, md: 5 },
                pb: { xs: 3, md: 4 },
                borderBottom: '1px solid #f0f0f0'
              }}>
                <Box sx={{
                  display: 'flex',
                  alignItems: 'center',
                  mb: { xs: 3, md: 4 },
                  pb: 2,
                  borderBottom: '2px solid #f8f9fa'
                }}>
                  {/* <Box sx={{
                    width: { xs: 36, sm: 40 },
                    height: { xs: 36, sm: 40 },
                    bgcolor: '#1976d2',
                    borderRadius: 2,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    mr: { xs: 2, sm: 3 }
                  }}>
                    <Add sx={{
                      fontSize: { xs: 20, sm: 24 },
                      color: 'white'
                    }} />
                  </Box> */}
                  <Box>
                    <Typography
                      variant={isMobile ? "h6" : "h5"}
                      sx={{
                        fontWeight: 700,
                        color: '#333',
                        fontSize: { xs: '1.1rem', sm: '1.25rem', md: '1.5rem' },
                        lineHeight: 1.2,
                        mb: 0.5
                      }}
                    >
                      Register Carttelas
                    </Typography>
                    <Typography
                      variant="body2"
                      sx={{
                        color: '#666',
                        fontSize: { xs: '0.8rem', sm: '0.875rem' }
                      }}
                    >
                      Add cards and set your bet amount
                    </Typography>
                  </Box>
                </Box>

                <Grid container spacing={{ xs: 2, sm: 3 }} alignItems="end">
                  <Grid item xs={12} sm={6} md={4} lg={3}>
                    <Box sx={{ mb: 1 }}>
                      <Typography
                        variant="body2"
                        sx={{
                          fontWeight: 600,
                          color: '#333',
                          mb: 1,
                          fontSize: { xs: '0.875rem', sm: '0.9rem' }
                        }}
                      >
                        Card Number
                      </Typography>
                    </Box>
                    <TextField
                      fullWidth
                      placeholder="Enter 1-400"
                      value={input}
                      onChange={e => setInput(e.target.value.replace(/[^0-9]/g, ''))}
                      type="number"
                      slotProps={{
                        htmlInput: { min: 1, max: 400 }
                      }}
                      disabled={!isBetValid}
                      sx={{
                        minWidth: { xs: '100%', sm: 140, md: 160 },
                        maxWidth: { xs: '100%', sm: 200, md: 220 },
                        '& .MuiOutlinedInput-root': {
                          borderRadius: 2,
                          bgcolor: !isBetValid ? 'rgba(0,0,0,0.05)' : '#f8f9fa',
                          '& fieldset': {
                            borderColor: '#e0e0e0',
                          },
                          '&:hover fieldset': {
                            borderColor: !isBetValid ? '#e0e0e0' : '#1976d2',
                          },
                          '&.Mui-focused fieldset': {
                            borderColor: '#1976d2',
                            borderWidth: 2,
                          },
                          '& input': {
                            py: { xs: 1.5, sm: 2 },
                            px: { xs: 1.5, sm: 2 },
                            fontSize: { xs: '0.9rem', sm: '1rem' },
                            fontWeight: 500,
                            textAlign: 'center'
                          }
                        }
                      }}
                    />
                  </Grid>

                  <Grid item xs={12} sm={6} md={4} lg={3}>
                    <Box sx={{ mb: 1 }}>
                      <Typography
                        variant="body2"
                        sx={{
                          fontWeight: 600,
                          color: '#333',
                          mb: 1,
                          fontSize: { xs: '0.875rem', sm: '0.9rem' }
                        }}
                      >
                        Bet Amount
                      </Typography>
                    </Box>
                    <TextField
                      fullWidth
                      placeholder="Enter amount"
                      value={betAmount}
                      onChange={e => setBetAmount(e.target.value.replace(/[^0-9.]/g, ''))}
                      type="number"
                      slotProps={{
                        htmlInput: { min: 0, step: 0.01, readOnly: betLocked }
                      }}
                      disabled={betLocked}
                      sx={{
                        minWidth: { xs: '100%', sm: 140, md: 160 },
                        maxWidth: { xs: '100%', sm: 200, md: 220 },
                        '& .MuiOutlinedInput-root': {
                          borderRadius: 2,
                          bgcolor: betLocked ? 'rgba(0,0,0,0.05)' : '#f8f9fa',
                          '& fieldset': {
                            borderColor: '#e0e0e0',
                          },
                          '&:hover fieldset': {
                            borderColor: betLocked ? '#e0e0e0' : '#1976d2',
                          },
                          '&.Mui-focused fieldset': {
                            borderColor: '#1976d2',
                            borderWidth: 2,
                          },
                          '& input': {
                            py: { xs: 1.5, sm: 2 },
                            px: { xs: 1.5, sm: 2 },
                            fontSize: { xs: '0.9rem', sm: '1rem' },
                            fontWeight: 500,
                            textAlign: 'center'
                          }
                        }
                      }}
                    />
                  </Grid>

                  <Grid item xs={12} sm={6} md={2}>
                    {betLocked && (
                      <Button
                        fullWidth
                        variant="outlined"
                        onClick={handleChangeBet}
                        sx={{
                          borderRadius: 2,
                          textTransform: 'none',
                          fontWeight: 600,
                          py: { xs: 1.5, sm: 2 },
                          fontSize: { xs: '0.875rem', sm: '0.9rem' },
                          color: '#ed6c02',
                          borderColor: '#ed6c02',
                          '&:hover': {
                            borderColor: '#d57c00',
                            bgcolor: 'rgba(237, 108, 2, 0.04)'
                          }
                        }}
                      >
                        Change Bet
                      </Button>
                    )}
                  </Grid>

                  <Grid item xs={12} sm={6} md={2}>
                    <Button
                      fullWidth
                      variant="contained"
                      onClick={handleAdd}
                      disabled={!isBetValid}
                      startIcon={<Add />}
                      sx={{
                        borderRadius: 2,
                        fontWeight: 600,
                        textTransform: 'none',
                        py: { xs: 1.5, sm: 2 },
                        fontSize: { xs: '0.875rem', sm: '0.9rem' },
                        bgcolor: '#1976d2',
                        '&:hover': {
                          bgcolor: '#1565c0'
                        },
                        '&:disabled': {
                          bgcolor: '#ccc'
                        }
                      }}
                    >
                      Add Card
                    </Button>
                  </Grid>

                  <Grid item xs={12} sm={6} md={2}>
                    <Button
                      fullWidth
                      variant="outlined"
                      onClick={handlePreview}
                      disabled={!isBetValid}
                      startIcon={<Visibility />}
                      sx={{
                        borderRadius: 2,
                        fontWeight: 600,
                        textTransform: 'none',
                        py: { xs: 1.5, sm: 2 },
                        fontSize: { xs: '0.875rem', sm: '0.9rem' },
                        color: '#666',
                        borderColor: '#e0e0e0',
                        '&:hover': {
                          borderColor: '#1976d2',
                          color: '#1976d2',
                          bgcolor: 'rgba(25, 118, 210, 0.04)'
                        },
                        '&:disabled': {
                          color: '#ccc',
                          borderColor: '#f0f0f0'
                        }
                      }}
                    >
                      Preview
                    </Button>
                  </Grid>
                </Grid>

                {error && (
                  <Box sx={{ mt: 3 }}>
                    <Typography
                      variant="body2"
                      sx={{
                        color: '#d32f2f',
                        p: 2,
                        bgcolor: 'rgba(211, 47, 47, 0.08)',
                        borderRadius: 2,
                        border: '1px solid rgba(211, 47, 47, 0.2)',
                        fontSize: { xs: '0.875rem', sm: '0.9rem' },
                        fontWeight: 500
                      }}
                    >
                      {error}
                    </Typography>
                  </Box>
                )}
              </Box>

              <Box sx={{ mb: 4 }}>
                <Typography
                  variant="h6"
                  sx={{
                    fontWeight: 600,
                    color: '#333',
                    mb: 2
                  }}
                >
                  Selected Cards ({cards.length})
                </Typography>

                {cards.length > 0 ? (
                  <Box sx={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    gap: 1,
                    p: 2,
                    bgcolor: 'rgba(76,175,80,0.1)',
                    borderRadius: 2,
                    border: '1px solid rgba(76,175,80,0.2)'
                  }}>
                    {cards.map(num => (
                      <Chip
                        key={num}
                        label={`#${num}`}
                        onDelete={() => handleRemove(num)}
                        sx={{
                          fontWeight: 600,
                          fontSize: 14,
                          bgcolor: '#4caf50',
                          color: 'white',
                          '& .MuiChip-deleteIcon': {
                            color: 'rgba(255,255,255,0.8)',
                            '&:hover': {
                              color: 'white'
                            }
                          }
                        }}
                      />
                    ))}
                  </Box>
                ) : (
                  <Typography
                    variant="body2"
                    sx={{
                      color: '#666',
                      fontStyle: 'italic',
                      p: 3,
                      textAlign: 'center',
                      bgcolor: 'rgba(0,0,0,0.02)',
                      borderRadius: 2,
                      border: '1px dashed #ccc'
                    }}
                  >
                    No cards selected yet. Add some cards to get started!
                  </Typography>
                )}
              </Box>

              <Box sx={{ textAlign: 'center' }}>
                <Button
                  variant="contained"
                  size="large"
                  disabled={cards.length === 0}
                  onClick={handleStartGame}
                  startIcon={<PlayArrow />}
                  sx={{
                    px: 4,
                    py: 2,
                    borderRadius: 3,
                    fontWeight: 700,
                    fontSize: { xs: 16, md: 18 },
                    textTransform: 'none',
                    background: 'linear-gradient(135deg, #4caf50 0%, #388e3c 100%)',
                    boxShadow: '0 4px 15px rgba(76,175,80,0.4)',
                    '&:hover': {
                      background: 'linear-gradient(135deg, #388e3c 0%, #2e7d32 100%)',
                      boxShadow: '0 6px 20px rgba(76,175,80,0.5)',
                      transform: 'translateY(-1px)'
                    },
                    '&:disabled': {
                      background: '#ccc',
                      boxShadow: 'none',
                      transform: 'none'
                    }
                  }}
                >
                  Start Game
                </Button>
              </Box>
            </Paper>
          </Grid>

          <Grid item xs={12} lg={4}>
            <Stack spacing={{ xs: 2, md: 3 }}>
              {isBetValid && cards.length > 0 && (
                <Paper sx={{
                  p: { xs: 2.5, sm: 3 },
                  borderRadius: 4,
                  bgcolor: 'white',
                  boxShadow: '0 4px 20px rgba(0,0,0,0.08)',
                  border: '1px solid #e0e0e0'
                }}>
                  <Typography
                    variant="h6"
                    sx={{
                      fontWeight: 700,
                      color: '#333',
                      mb: { xs: 2, sm: 3 },
                      textAlign: 'center',
                      fontSize: { xs: '1.1rem', sm: '1.25rem' }
                    }}
                  >
                    Game Summary
                  </Typography>

                  <Stack spacing={{ xs: 1.5, sm: 2 }}>
                    <Box sx={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      p: { xs: 1.5, sm: 2 },
                      bgcolor: 'rgba(25,118,210,0.1)',
                      borderRadius: 2
                    }}>
                      <Typography
                        variant="body1"
                        fontWeight={600}
                        sx={{ fontSize: { xs: '0.9rem', sm: '1rem' } }}
                      >
                        Total Bet:
                      </Typography>
                      <Typography
                        variant="body1"
                        fontWeight={700}
                        color="primary"
                        sx={{ fontSize: { xs: '0.9rem', sm: '1rem' } }}
                      >
                        ${totalBet.toFixed(2)}
                      </Typography>
                    </Box>

                    <Box sx={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      p: { xs: 1.5, sm: 2 },
                      bgcolor: 'rgba(244,67,54,0.1)',
                      borderRadius: 2
                    }}>
                      <Typography
                        variant="body1"
                        fontWeight={600}
                        sx={{ fontSize: { xs: '0.9rem', sm: '1rem' } }}
                      >
                        Commission (15%):
                      </Typography>
                      <Typography
                        variant="body1"
                        fontWeight={700}
                        color="error"
                        sx={{ fontSize: { xs: '0.9rem', sm: '1rem' } }}
                      >
                        -${commission.toFixed(2)}
                      </Typography>
                    </Box>

                    <Box sx={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      p: { xs: 1.5, sm: 2 },
                      bgcolor: 'rgba(76,175,80,0.1)',
                      borderRadius: 2
                    }}>
                      <Typography
                        variant="body1"
                        fontWeight={600}
                        sx={{ fontSize: { xs: '0.9rem', sm: '1rem' } }}
                      >
                        Winning Amount:
                      </Typography>
                      <Typography
                        variant="body1"
                        fontWeight={700}
                        color="success.main"
                        sx={{ fontSize: { xs: '0.9rem', sm: '1rem' } }}
                      >
                        ${winningAmount.toFixed(2)}
                      </Typography>
                    </Box>

                    <Box sx={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      p: { xs: 1.5, sm: 2 },
                      bgcolor: 'rgba(156,39,176,0.1)',
                      borderRadius: 2
                    }}>
                      <Typography
                        variant="body1"
                        fontWeight={600}
                        sx={{ fontSize: { xs: '0.9rem', sm: '1rem' } }}
                      >
                        Pattern:
                      </Typography>
                      <Typography
                        variant="body1"
                        fontWeight={700}
                        color="secondary"
                        sx={{ fontSize: { xs: '0.9rem', sm: '1rem' } }}
                      >
                        {WINNING_PATTERNS.find(p => p.value === winningPattern)?.label}
                      </Typography>
                    </Box>
                  </Stack>
                </Paper>
              )}

              {previewCard && (
                <Paper sx={{
                  p: { xs: 2.5, sm: 3 },
                  borderRadius: 4,
                  bgcolor: 'white',
                  boxShadow: '0 4px 20px rgba(0,0,0,0.08)',
                  border: '1px solid #e0e0e0',
                  position: 'relative'
                }}>
                  <Typography
                    variant="h6"
                    sx={{
                      fontWeight: 700,
                      color: '#333',
                      mb: { xs: 2, sm: 3 },
                      textAlign: 'center',
                      fontSize: { xs: '1.1rem', sm: '1.25rem' }
                    }}
                  >
                    Card Preview
                  </Typography>

                  <IconButton
                    size="small"
                    onClick={() => setPreviewCard(null)}
                    sx={{
                      position: 'absolute',
                      top: { xs: 6, sm: 8 },
                      right: { xs: 6, sm: 8 },
                      bgcolor: 'rgba(0,0,0,0.1)',
                      width: { xs: 32, sm: 36 },
                      height: { xs: 32, sm: 36 },
                      '&:hover': {
                        bgcolor: 'rgba(0,0,0,0.2)'
                      }
                    }}
                  >
                    <CloseIcon fontSize="small" />
                  </IconButton>

                  <Box sx={{
                    display: 'flex',
                    justifyContent: 'center',
                    overflow: 'hidden'
                  }}>
                    <BingoCard card={previewCard} isMobile={isMobile} />
                  </Box>
                </Paper>
              )}
            </Stack>
          </Grid>
        </Grid>

        <Box sx={{
          mt: { xs: 4, md: 6 },
          textAlign: 'center',
          py: { xs: 2, md: 3 },
          borderTop: '1px solid #e0e0e0'
        }}>
          <Typography
            variant="body2"
            sx={{
              color: '#666',
              mb: 1,
              fontSize: { xs: '0.875rem', sm: '0.9rem' }
            }}
          >
            You can register multiple cards. Each card number must be unique and between 1 and 400.
          </Typography>
          <Typography
            variant="body2"
            sx={{
              color: '#999',
              fontSize: { xs: '0.8rem', sm: '0.875rem' }
            }}
          >
            All rights reserved. Contact: +251993676861
          </Typography>
        </Box>
      </Container>
    </Box>
  );
} 
