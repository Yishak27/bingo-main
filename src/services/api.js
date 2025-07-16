import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'https://cho-bingo-api.onrender.com/api';

let token = null;

export function setToken(newToken) {
  token = newToken;
}

function authHeaders() {
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export async function login(username, password) {
  const res = await axios.post(`${API_URL}/auth/login`, { username, password });
  if (res.data.token) setToken(res.data.token);
  return res.data;
}

export async function getGames() {
  const res = await axios.get(`${API_URL}/games`, { headers: authHeaders() });
  return res.data;
}

// Add more API functions as needed, e.g. for cards, branches, etc. 
