import { useEffect, useState, useContext } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  Music2,
  Disc3,
  Mic2,
  Pencil,
  UserRound,
  Library,
  Settings,
  Compass,
  ListMusic,
  Heart,
  Plus,
  Sun,
  Volume2,
  Bell,
} from "lucide-react";
import { ThemeContext } from "../ThemeContext";
import { usePlayer } from "../context/PlayerContext";
import { PageTitle } from "./Collection";
import api, { mediaUrl } from "../services/api";

function Actions({ items }) {
  return (
    <div className="actionGrid">
      {items.map(([Icon, title, copy, path]) => (
        <Link key={title} to={path}>
          <Icon />
          <b>{title}</b>
          <small>{copy}</small>
        </Link>
      ))}
    </div>
  );
}
function Preferences() {
  const { theme, toggleTheme } = useContext(ThemeContext),
    { volume, setVolume } = usePlayer();
  const [alerts, change] = useState(
    () => localStorage.getItem("notifications") !== "off",
  );
  return (
    <div className="formPage">
      <PageTitle tag="Preferences" title="Settings" />
      <section className="editor">
        <label className="switchLine">
          <Sun />
          Dark mode
          <input
            type="checkbox"
            checked={theme === "dark"}
            onChange={toggleTheme}
          />
        </label>
        <label className="switchLine">
          <Bell />
          Notifications
          <input
            type="checkbox"
            checked={alerts}
            onChange={(e) => {
              change(e.target.checked);
              localStorage.setItem(
                "notifications",
                e.target.checked ? "on" : "off",
              );
            }}
          />
        </label>
        <label>
          <span className="actions">
            <Volume2 />
            Player volume · {Math.round(volume * 100)}%
          </span>
          <input
            type="range"
            min="0"
            max="1"
            step=".01"
            value={volume}
            onChange={(e) => setVolume(+e.target.value)}
          />
        </label>
      </section>
    </div>
  );
}
function Profile({ edit }) {
  const [user, set] = useState(null),
    [error, fail] = useState(""),
    [busy, wait] = useState(false),
    nav = useNavigate();
  useEffect(() => {
    api
      .get("/account/user/")
      .then((r) => set(r.data))
      .catch(() => fail("Unable to load profile."));
  }, []);
  async function save(e) {
    e.preventDefault();
    wait(true);
    const data = new FormData(e.currentTarget);
    if (!data.get("user_picture").size) data.delete("user_picture");
    try {
      await api.patch("/account/user/update/", data);
      nav("/profile");
    } catch {
      fail("Could not save. Check your phone number and image.");
    } finally {
      wait(false);
    }
  }
  if (!user) return <p className="quietBox">{error || "Loading profile…"}</p>;
  if (edit)
    return (
      <div className="formPage">
        <PageTitle tag="Account" title="Edit profile" />
        <form className="editor" onSubmit={save}>
          <label>
            Profile photo
            <input type="file" name="user_picture" accept="image/*" />
          </label>
          <label>
            Bio
            <textarea name="bio" rows="4" defaultValue={user.bio} />
          </label>
          <label>
            Phone number
            <input
              name="phone_number"
              type="tel"
              maxLength="15"
              defaultValue={user.phone_number}
            />
          </label>
          {error && <p role="alert">{error}</p>}
          <div className="actions">
            <button type="submit" className="solid" disabled={busy}>
              Save changes
            </button>
            <Link to="/profile">Cancel</Link>
          </div>
        </form>
      </div>
    );
  return (
    <>
      <section className="collectionHero portrait">
        {user.user_picture ? (
          <img className="art" src={mediaUrl(user.user_picture)} alt="" />
        ) : (
          <div className="avatar">
            <UserRound />
          </div>
        )}
        <div>
          <PageTitle tag="Your profile" title={user.username} />
          <p>{[user.first_name, user.last_name].filter(Boolean).join(" ")}</p>
          <p>{user.bio}</p>
          <div className="actions">
            <Link className="solid" to="/updateprofile">
              <Pencil />
              Edit profile
            </Link>
            <Link className="secondaryAction" to="/setting">
              <Settings />
              Settings
            </Link>
          </div>
        </div>
      </section>
      <Actions
        items={[
          [Library, "Library", "Liked tracks and collections", "/library"],
          [
            ListMusic,
            "Playlists",
            user.playlists.length +
              (user.playlists.length === 1 ? " playlist" : " playlists"),
            "/playlists",
          ],
          [Plus, "Add music", "Create tracks, artists and albums", "/services"],
        ]}
      />
    </>
  );
}
export default function Account() {
  const path = useLocation().pathname;
  if (path === "/setting") return <Preferences />;
  if (["/profile", "/updateprofile"].includes(path))
    return <Profile edit={path === "/updateprofile"} />;
  const about = path === "/about";
  return (
    <>
      <section className="infoHero">
        <small>Musicify</small>
        <h1>{about ? "About Musicify" : "Create music collections"}</h1>
        <p>
          {about
            ? "Browse the catalog, save your favorite tracks and build playlists for the way you listen."
            : "Add music you have permission to share. Organize it by artist, album or playlist."}
        </p>
      </section>
      <Actions
        items={
          about
            ? [
                [Compass, "Discover", "Listen to the latest additions", "/"],
                [
                  Heart,
                  "Your library",
                  "Return to songs you liked",
                  "/library",
                ],
                [
                  ListMusic,
                  "Playlists",
                  "Build your own listening queue",
                  "/playlists",
                ],
              ]
            : [
                [
                  Music2,
                  "Upload song",
                  "Add audio and cover art",
                  "/createsong",
                ],
                [
                  Mic2,
                  "New artist",
                  "Add an artist and biography",
                  "/createartist",
                ],
                [
                  Disc3,
                  "New album",
                  "Organize a release · Admin only",
                  "/createalbum",
                ],
                [
                  ListMusic,
                  "New playlist",
                  "Group songs from the catalog",
                  "/createplaylist",
                ],
              ]
        }
      />
    </>
  );
}
