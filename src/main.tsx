import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';

try {
  // Clear any legacy client attendance logs so the semester starts clean from scratch
  localStorage.removeItem('SANNIDHI _mock_data_attendance');
} catch {}

ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
