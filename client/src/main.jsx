import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';

import App from './App';
import './index.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <App />
      <Toaster
        position="bottom-right"
        gutter={8}
        toastOptions={{
          duration: 3500,
          style: {
            background: '#ffffff',
            color: '#100e0c',
            border: '1px solid rgba(12, 9, 7, 0.10)',
            borderRadius: 0,
            padding: '10px 14px',
            fontSize: 13,
            fontFamily: 'Inter, system-ui, sans-serif',
            boxShadow: '0 20px 50px -20px rgba(12,9,7,0.18)',
          },
          success: {
            iconTheme: { primary: '#7d9148', secondary: '#ffffff' },
          },
          error: {
            iconTheme: { primary: '#dc3a2b', secondary: '#ffffff' },
          },
        }}
      />
    </BrowserRouter>
  </React.StrictMode>
);
