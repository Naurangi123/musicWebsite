import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import { apiUrl } from '../services/api';

const Register = () => {
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleRegister = async (e) => {
    e.preventDefault();
    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    setError('');

    try {
      const response = await axios.post(`${apiUrl}/account/register/`, {
        username,
        email,
        password,
        confirmPassword,
      });
      const { token } = response.data;
      if (token) {
        sessionStorage.setItem('token', token);
        navigate('/login');
      } else {
        setError('Registration successful, but no token returned');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed');
    }
  };

  return (
    <div className="auth-screen">
      <div className="auth-panel">
        <Link className="wordmark" to="/">musicify.</Link>
        <h2 className="text-3xl font-bold studio-text text-center mb-6">Create your account</h2>
        <form onSubmit={handleRegister} className="flex flex-col gap-4">
          <label>Username<input required autoComplete="username" type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            className="w-full px-4 py-3 rounded-md studio-raised studio-text studio-placeholder focus:outline-none focus:ring-2 focus:studio-focus"
          /></label>
          <label>Email<input required autoComplete="email" type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full px-4 py-3 rounded-md studio-raised studio-text studio-placeholder focus:outline-none focus:ring-2 focus:studio-focus"
          /></label>
          <label>Password<input required autoComplete="new-password" type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full px-4 py-3 rounded-md studio-raised studio-text studio-placeholder focus:outline-none focus:ring-2 focus:studio-focus"
          /></label>
          <label>Confirm Password<input required autoComplete="new-password" type="password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            className="w-full px-4 py-3 rounded-md studio-raised studio-text studio-placeholder focus:outline-none focus:ring-2 focus:studio-focus"
          /></label>
          <button
            type="submit"
            className="studio-action hover:studio-action studio-text font-semibold py-3 rounded-md transition duration-300"
          >
            Register
          </button>
          {error && <p role="alert" className="studio-error text-center">{error}</p>}
        </form>
        <p className="text-center studio-muted mt-6">
          Already have an account?{' '}
          <Link to="/login" className="studio-link hover:underline">
            Login
          </Link>
        </p>
      </div>
    </div>
  );
};

export default Register;
