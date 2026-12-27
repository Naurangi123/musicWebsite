import { Link, useLocation } from 'react-router-dom';
import { Search, Plus, UserRound } from 'lucide-react';

export default function Navbar({ isAuthenticated }) {
  const { pathname } = useLocation();
  return <header className="topline">
    <Link to="/" className="wordmark">musicify.</Link>
    <nav aria-label="Browse">
      {['songs','albums','artists'].map(item =>
        <Link key={item} aria-current={pathname.split('/')[1] === item ? 'page' : undefined} to={'/'+item}>{item}</Link>)}
    </nav>
    <Link aria-label="Search" to="/search"><Search size={21}/></Link>
    <Link aria-label="Create playlist" to="/createplaylist"><Plus size={21}/></Link>
    <Link className="account-chip" to={isAuthenticated ? '/profile' : '/login'}><UserRound size={17}/>{isAuthenticated ? 'Profile' : 'Sign in'}</Link>
  </header>;
}
