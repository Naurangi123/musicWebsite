import React, { useState } from 'react';
import { useNavigate, Link, useLocation } from 'react-router-dom';
import axios from 'axios';
import { apiUrl } from '../services/api';

const Login = ({ loggedInUser }) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const response = await axios.post(`${apiUrl}/account/login/`, {
        username,
        password,
      }, { withCredentials: true });
      const token = response.data.token;
      sessionStorage.setItem('token', token);
      loggedInUser(true);
      navigate(location.state?.from?.pathname || '/', { replace: true });
    } catch (err) {
      setError('Invalid credentials');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-screen">
      <div className="auth-panel">
        <Link className="wordmark" to="/">musicify.</Link>
        <h2 className="text-3xl font-bold studio-text text-center mb-6">Welcome back</h2>
        <form onSubmit={handleLogin} className="flex flex-col gap-4">
          <label>Username<input required autoComplete="username" type="text"
            className="w-full px-4 py-3 rounded-md studio-raised studio-text studio-placeholder focus:outline-none focus:ring-2 focus:studio-focus"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
          /></label>
          <label>Password<input required autoComplete="current-password" type="password"
            className="w-full px-4 py-3 rounded-md studio-raised studio-text studio-placeholder focus:outline-none focus:ring-2 focus:studio-focus"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          /></label>
          <button
            type="submit"
            disabled={loading}
            className="studio-action hover:studio-action studio-text font-semibold py-3 rounded-md transition duration-300"
          >
            {loading ? 'Logging in...' : 'Login'}
          </button>
          {error && <p role="alert" className="studio-error text-center mt-2">{error}</p>}
        </form>
        <p className="text-center studio-muted mt-6">
          Don’t have an account?{' '}
          <Link to="/register" className="studio-link hover:underline">
            Register
          </Link>
        </p>
      </div>
    </div>
  );
};

export default Login;
