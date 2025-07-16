import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'https://cho-bingo-api.onrender.com/api';

const COMMISSION_KEY = 'bingo_commissions';

function getLocalCommissions() {
  try {
    return JSON.parse(localStorage.getItem(COMMISSION_KEY)) || [];
  } catch {
    return [];
  }
}

function setLocalCommissions(commissions) {
  localStorage.setItem(COMMISSION_KEY, JSON.stringify(commissions));
}

export { getLocalCommissions };

export function addCommission({ amount, percentage = 12, createdAt = new Date().toISOString() }) {
  const user = JSON.parse(localStorage.getItem('user'));
  if (!user || !user.branch) throw new Error('No branch info for commission');
  const commission = {
    branch: user.branch,
    amount,
    percentage,
    createdAt,
    synced: false,
  };
  const commissions = getLocalCommissions();
  commissions.push(commission);
  setLocalCommissions(commissions);
}

export async function syncCommissions() {
  const commissions = getLocalCommissions();
  const unsynced = commissions.filter(c => !c.synced);
  if (unsynced.length === 0) return;
  const token = localStorage.getItem('token');
  for (const commission of unsynced) {
    try {
      await axios.post(`${API_URL}/commissions`, commission, {
        headers: { Authorization: `Bearer ${token}` },
      });
      commission.synced = true;
    } catch (err) {
      // If any fail, stop and try again later
      break;
    }
  }
  setLocalCommissions(commissions);
}

export function getBranchTotalCommission() {
  const user = JSON.parse(localStorage.getItem('user'));
  if (!user || !user.branch) return 0;
  const commissions = getLocalCommissions();
  return commissions.filter(c => c.branch === user.branch).reduce((sum, c) => sum + (c.amount || 0), 0);
}

// Optionally, call syncCommissions on app start and when online
window.addEventListener('online', syncCommissions); 
