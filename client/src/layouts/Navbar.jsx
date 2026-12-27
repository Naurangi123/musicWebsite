import { Link, useNavigate, useLocation } from "react-router-dom";
import { Search, Plus, UserRound, AudioLines, Sun, Moon } from "lucide-react";
import { useContext } from "react";
import { ThemeContext } from "../ThemeContext";
export default function Navbar({ isAuthenticated }) {
  const { theme, toggleTheme } = useContext(ThemeContext);
  const navigate = useNavigate(),
    loc = useLocation();
  return (
    <header className="topline">
      <Link className="compactLogo" aria-label="Musicify" to="/">
        <AudioLines />
      </Link>
      <form
        key={loc.pathname + loc.search}
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          navigate(
            "/search?q=" +
              encodeURIComponent(e.currentTarget.elements.q.value.trim()),
          );
        }}
      >
        <Search size={19} />
        <input
          name="q"
          type="search"
          defaultValue={new URLSearchParams(loc.search).get("q") || ""}
          placeholder="Search music"
          autoFocus={loc.pathname === "/search" && !loc.search}
          aria-label="Search songs or artists"
        />
      </form>
      <button onClick={toggleTheme} aria-label="Switch theme">
        {theme === "dark" ? <Sun size={19} /> : <Moon size={19} />}
      </button>
      <Link className="newLink" to="/createplaylist" aria-label="New playlist">
        <Plus size={20} />
      </Link>
      <Link
        className="account-chip"
        to={isAuthenticated ? "/profile" : "/login"}
      >
        <UserRound size={17} />
        {isAuthenticated ? "Profile" : "Sign in"}
      </Link>
    </header>
  );
}
