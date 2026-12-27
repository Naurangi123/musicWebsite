import React, { Suspense, useState, useEffect } from "react";
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  useLocation,
  Link,
} from "react-router-dom";
import { MotionConfig } from "framer-motion";
import Sidebar from "./layouts/Sidebar";
import Loading from "./layouts/Loading";
import PlayerBar from "./components/PlayerBar";
import "./index.css";
import "./styles/premium.css";
import "./styles/pages.css";

const Home = React.lazy(() => import("./pages/Home"));
const Account = React.lazy(() => import("./pages/Account"));
const Detail = React.lazy(() => import("./pages/Detail"));
const Collection = React.lazy(() => import("./pages/Collection"));
const Create = React.lazy(() => import("./pages/Create"));
const Login = React.lazy(() => import("./AuthPage/Login"));
const Register = React.lazy(() => import("./AuthPage/Register"));
const pages = [
  [Home, ["/", "/search", "/songs", "/allsongs"]],
  [Account, ["/about", "/services", "/setting"]],
  [Account, ["/profile", "/updateprofile"], true],
  [
    Detail,
    ["/songs/:id", "/song/:id/play", "/artists/:id", "/albums/:id"],
    true,
  ],
  [
    Collection,
    ["/artists", "/albums", "/playlists", "/playlists/:id", "/library"],
    true,
  ],
  [
    Create,
    ["/createsong", "/createartist", "/createalbum", "/createplaylist"],
    true,
  ],
];
function Status({ denied = false }) {
  return (
    <div className="auth-screen">
      <section className="auth-panel">
        <Link className="wordmark" to="/">
          Musicify
        </Link>
        <h1>{denied ? "Sign in required" : "Page not found"}</h1>
        <p>
          {denied
            ? "Sign in to open your music library."
            : "This link may have changed."}
        </p>
        <Link className="solid" to={denied ? "/login" : "/"}>
          {denied ? "Sign in" : "Discover music"}
        </Link>
      </section>
    </div>
  );
}
function App() {
  const loc = useLocation(),
    [signed, set] = useState(() => Boolean(sessionStorage.getItem("token")));
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [loc.pathname]);
  function logout() {
    sessionStorage.removeItem("token");
    sessionStorage.removeItem("role");
    set(false);
  }
  return (
    <>
      <Suspense fallback={<Loading />}>
        <Routes>
          <Route
            path="/login"
            element={
              signed ? (
                <Navigate to="/" replace />
              ) : (
                <Login loggedInUser={set} />
              )
            }
          />
          <Route
            path="/register"
            element={signed ? <Navigate to="/" replace /> : <Register />}
          />
          <Route path="/unauthorized" element={<Status denied />} />
          <Route
            element={<Sidebar isAuthenticated={signed} handleLogout={logout} />}
          >
            {pages.flatMap(([Page, paths, privatePage]) =>
              paths.map((path) => (
                <Route
                  key={path}
                  path={path}
                  element={
                    privatePage && !signed ? (
                      <Navigate to="/login" replace state={{ from: loc }} />
                    ) : (
                      <div className="routePage" key={loc.pathname}>
                        <Page />
                      </div>
                    )
                  }
                />
              )),
            )}
          </Route>
          <Route path="*" element={<Status />} />
        </Routes>
      </Suspense>
      <PlayerBar />
    </>
  );
}
export default function Root() {
  return (
    <BrowserRouter>
      <MotionConfig reducedMotion="user">
        <App />
      </MotionConfig>
    </BrowserRouter>
  );
}
