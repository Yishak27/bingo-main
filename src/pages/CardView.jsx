import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Box, Typography, Paper, CircularProgress } from '@mui/material';
import { getBingoCard } from '../utils';

function BingoCard({ card, calledNumbers }) {
  if (!card) return null;
  const marked = card.map(row => row.map(num => num === 0 || calledNumbers.includes(num)));
  return (
    <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 1, width: 260, m: '0 auto', boxShadow: 2, border: '1px solid #ccc', borderRadius: 2, bgcolor: 'white' }}>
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

export default function CardView() {
  const { cardNumber } = useParams();
  const num = parseInt(cardNumber, 10);
  const [card, setCard] = useState(null);
  const [loading, setLoading] = useState(true);
  let calledNumbers = [];
  try {
    calledNumbers = JSON.parse(localStorage.getItem('bingo_called_numbers')) || [];
  } catch {}
  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      const c = await getBingoCard(num);
      if (!cancelled) {
        setCard(c);
        setLoading(false);
      }
    }
    if (!isNaN(num) && num >= 1 && num <= 400) load();
    else setLoading(false);
    return () => { cancelled = true; };
  }, [num]);
  if (isNaN(num) || num < 1 || num > 400) {
    return <Typography color="error">Invalid card number</Typography>;
  }
  return (
    <Box sx={{ p: { xs: 2, md: 4 }, width: '100%', maxWidth: 600, mx: 'auto' }}>
      <Typography variant="h4" gutterBottom>Card #{num}</Typography>
      {loading ? <CircularProgress sx={{ m: 2 }} /> : <BingoCard card={card} calledNumbers={calledNumbers} />}
    </Box>
  );
} 