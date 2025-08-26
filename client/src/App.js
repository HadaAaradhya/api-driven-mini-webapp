import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Link, useLocation } from 'react-router-dom';
import { Search, Database, Github, Home } from 'lucide-react';
import SearchPage from './components/SearchPage';
import DashboardPage from './components/DashboardPage';
import './App.css';

function Navigation() {
  const location = useLocation();
  
  return (
    <nav className="navbar">
      <div className="container">
        <div className="nav-brand">
          <Github size={24} />
          <span>GitHub Repo Search</span>
        </div>
        <div className="nav-links">
          <Link 
            to="/" 
            className={`nav-link ${location.pathname === '/' ? 'active' : ''}`}
          >
            <Home size={20} />
            Search
          </Link>
          <Link 
            to="/dashboard" 
            className={`nav-link ${location.pathname === '/dashboard' ? 'active' : ''}`}
          >
            <Database size={20} />
            Dashboard
          </Link>
        </div>
      </div>
    </nav>
  );
}

function App() {
  const [isOnline, setIsOnline] = useState(true);

  useEffect(() => {
    const checkServerHealth = async () => {
      try {
        const response = await fetch('/api/health');
        setIsOnline(response.ok);
      } catch (error) {
        setIsOnline(false);
      }
    };

    checkServerHealth();
    const interval = setInterval(checkServerHealth, 30000); // Check every 30 seconds

    return () => clearInterval(interval);
  }, []);

  return (
    <Router>
      <div className="App">
        <Navigation />
        
        {!isOnline && (
          <div className="alert alert-error">
            <strong>Warning:</strong> Server appears to be offline. Some features may not work properly.
          </div>
        )}
        
        <main className="main-content">
          <Routes>
            <Route path="/" element={<SearchPage />} />
            <Route path="/dashboard" element={<DashboardPage />} />
          </Routes>
        </main>
      </div>
    </Router>
  );
}

export default App;
