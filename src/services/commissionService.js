import axios from 'axios';
import { v4 as uuidv4 } from 'uuid';

const API_URL = import.meta.env.VITE_API_URL || 'https://cho-bingo-api.onrender.com/api';

const COMMISSION_KEY = 'bingo_commissions';

function getLocalCommissions() {
  try {
    console.log("Amen Testing",JSON.parse(localStorage.getItem(COMMISSION_KEY)) || [])
    return JSON.parse(localStorage.getItem(COMMISSION_KEY)) || [].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  } catch {
    return [];
  }
}

function setLocalCommissions(commissions) {
  localStorage.setItem(COMMISSION_KEY, JSON.stringify(commissions));
}

export { getLocalCommissions };

export function addCommission({ amount, percentage = 15, createdAt = new Date().toISOString(), id }) {
  const user = JSON.parse(localStorage.getItem('user'));
  if (!user || !user.branch) {
    console.error('No branch info for commission');
    return;
  }

  // Use provided id or generate a new one
  const commissionId = id || uuidv4();

  const commission = {
    id: commissionId,
    branch: user.branch,
    amount,
    percentage,
    createdAt,
    synced: false,
  };

  const commissions = getLocalCommissions();
  // Prevent duplicate commissions by id
  if (commissions.some(c => c.id === commission.id)) {
    console.warn('Duplicate commission detected, not adding:', commission.id);
    return;
  }
  commissions.push(commission);
  setLocalCommissions(commissions);

  console.log('Commission added to local storage:', commission);

  // Try to sync immediately if online
  if (navigator.onLine) {
    syncCommissions();
  }
}

export async function syncCommissions() {
  if (!navigator.onLine) {
    console.log('Offline - skipping commission sync');
    return;
  }
  
  const commissions = getLocalCommissions();
  const unsynced = commissions.filter(c => !c.synced);
  
  if (unsynced.length === 0) {
    console.log('No unsynced commissions to sync');
    return;
  }
  
  console.log(`Syncing ${unsynced.length} commissions to backend`);
  
  const token = localStorage.getItem('token');
  if (!token) {
    console.log('No token available for commission sync');
    return;
  }
  
  for (const commission of unsynced) {
    try {
      await axios.post(`${API_URL}/commissions`, commission, {
        headers: { Authorization: `Bearer ${token}` },
      });
      commission.synced = true;
      console.log('Commission synced successfully:', commission);
    } catch (err) {
      console.error('Failed to sync commission:', err);
      // If any fail, stop and try again later
      break;
    }
  }
  
  setLocalCommissions(commissions);
}

export async function fetchCommissionsFromBackend() {
  if (!navigator.onLine) {
    console.log('Offline - using local commissions only');
    return getLocalCommissions();
  }
  
  const user = JSON.parse(localStorage.getItem('user'));
  if (!user || !user.branch) {
    console.log('No user or branch info - using local commissions');
    return getLocalCommissions();
  }
  
  const token = localStorage.getItem('token');
  if (!token) {
    console.log('No token available - using local commissions');
    return getLocalCommissions();
  }
  
  try {
    console.log('Fetching commissions from backend for branch:', user.branch);
    const response = await axios.get(`${API_URL}/commissions/branch/${user.branch}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    
    const backendCommissions = response.data;
    console.log('Fetched commissions from backend:', backendCommissions);
    
    // Merge with local unsynced commissions
    const localCommissions = getLocalCommissions();
    const unsyncedLocal = localCommissions.filter(c => !c.synced);
    
    const allCommissions = [...backendCommissions, ...unsyncedLocal];
    console.log('Combined commissions (backend + local unsynced):', allCommissions);
    
    return allCommissions;
  } catch (err) {
    console.error('Failed to fetch commissions from backend:', err);
    console.log('Falling back to local commissions');
    return getLocalCommissions();
  }
}

export function getBranchTotalCommission() {
  const user = JSON.parse(localStorage.getItem('user'));
  if (!user || !user.branch) return 0;
  const commissions = getLocalCommissions();
  return commissions.filter(c => c.branch === user.branch).reduce((sum, c) => sum + (c.amount || 0), 0);
}

// Sync commissions when coming back online
window.addEventListener('online', () => {
  console.log('Back online - syncing commissions');
  syncCommissions();
});

// Initial sync on app load if online
if (navigator.onLine) {
  setTimeout(() => {
    syncCommissions();
  }, 1000);
} 
