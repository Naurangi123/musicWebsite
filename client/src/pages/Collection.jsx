import { useEffect, useState } from "react";
import { Link, useParams, useLocation, useNavigate } from "react-router-dom";
import {
  Plus,
  ArrowLeft,
  Trash2,
  Play,
  Pause,
  Heart,
  Disc3,
  Music2,
} from "lucide-react";
import Artwork from "../components/Artwork";
import { usePlayer, artistOf } from "../context/PlayerContext";
import api from "../services/api";

export function PageTitle({ tag, title, children }) {
  return (
    <header className="page-title">
      <div>
        <small>{tag}</small>
        <h1>{title}</h1>
      </div>
      {children}
    </header>
  );
}
export const trackCount = (n) => n + (n === 1 ? " track" : " tracks");
export function TrackList({ songs, remove }) {
  const { playTrack, togglePlay, currentTrack, isPlaying } = usePlayer();
  return songs.map((t) => {
    const same = currentTrack?.id === t.id;
    return (
      <div
        className={"songRow " + (same && isPlaying ? "active" : "")}
        key={t.id}
      >
        <button
          disabled={!t.audio}
          aria-label={(same && isPlaying ? "Pause " : "Play ") + t.title}
          onClick={() => (same ? togglePlay() : playTrack(t, songs))}
        >
          {same && isPlaying ? <Pause /> : <Play />}
        </button>
        <Artwork track={t} />
        <Link className="meta" to={"/song/" + t.id + "/play"}>
          <b>{t.title}</b>
          <small>{artistOf(t)}</small>
        </Link>
        <span>{t.duration?.replace(/^00:/, "")}</span>
        {remove && (
          <button aria-label={"Remove " + t.title} onClick={() => remove(t)}>
            <Trash2 size={16} />
          </button>
        )}
      </div>
    );
  });
}
function Cards({ kind, items }) {
  if (!items.length)
    return (
      <div className="quietBox">
        <Disc3 />
        No {kind} yet.
      </div>
    );
  return (
    <div className="collectionGrid">
      {items.map((t) => (
        <Link
          key={t.id}
          className={"tile " + (kind === "artists" ? "artistTile" : "")}
          to={"/" + kind + "/" + t.id}
        >
          <Artwork
            track={{
              ...t,
              coverImage:
                t.image_url ||
                t.cover_image ||
                t.cover_image_url ||
                t.songs?.[0]?.song_cover_url,
            }}
          />
          <b title={t.name}>{t.name}</b>
          <small>
            {kind === "artists"
              ? t.nationality || "Artist"
              : kind === "albums"
                ? artistOf(t)
                : trackCount(t.songs.length)}
          </small>
        </Link>
      ))}
    </div>
  );
}
export default function Collection() {
  const kind = useLocation().pathname.split("/")[1],
    { id } = useParams(),
    nav = useNavigate();
  const library = kind === "library",
    playlist = kind === "playlists";
  const [data, setData] = useState(null),
    [error, fail] = useState(""),
    [version, reload] = useState(0),
    [busy, setBusy] = useState(false),
    [query, filter] = useState("");
  const { playTrack } = usePlayer();
  useEffect(() => {
    let alive = true;
    fail("");
    Promise.all([
      api.get("/" + (library ? "playlists" : kind) + "/"),
      library ? api.get("/liked/") : id ? api.get("/songs/") : null,
    ])
      .then(([a, b]) => {
        if (alive) setData([a.data.results || a.data, b?.data || []]);
      })
      .catch(() => {
        if (alive) fail("Could not load your collection.");
      });
    return () => {
      alive = false;
    };
  }, [kind, id, library, version]);
  const back = (
    <Link className="backLink" to="/playlists">
      <ArrowLeft size={16} />
      All playlists
    </Link>
  );
  const retry = error && (
    <p className="quietBox" role="alert">
      {error}
      <button onClick={() => reload((v) => v + 1)}>Retry</button>
    </p>
  );
  if (!data)
    return (
      retry || (
        <p className="quietBox" role="status">
          Loading music…
        </p>
      )
    );
  const [items, extra] = data;
  if (id) {
    const p = items.find((t) => String(t.id) === id);
    if (!p)
      return (
        <>
          {back}
          <p className="quietBox">Playlist not found.</p>
        </>
      );
    const songs = p.songs || [],
      available = extra.filter((t) => !songs.some((s) => s.id === t.id));
    async function change(action, t) {
      if (
        action !== "add" &&
        !window.confirm(
          action === "delete"
            ? "Delete this playlist?"
            : "Remove this track from the playlist?",
        )
      )
        return;
      setBusy(true);
      fail("");
      try {
        const url = "/playlists/" + id + "/";
        if (action === "delete") {
          await api.delete(url + "delete/");
          nav("/playlists", { replace: true });
          return;
        }
        if (action === "add")
          await api.put(url + "add-song/", { song_id: t.id });
        else await api.delete(url + "songs/" + t.id + "/");
        reload((v) => v + 1);
      } catch {
        fail("Could not update this playlist.");
      } finally {
        setBusy(false);
      }
    }
    const first = songs.find((t) => t.audio);
    return (
      <>
        {back}
        <section className="collectionHero">
          <Artwork track={p} />
          <div>
            <PageTitle
              tag={
                (p.is_public ? "Public" : "Private") +
                " playlist · " +
                trackCount(songs.length)
              }
              title={p.name}
            />
            <div className="actions">
              {first && (
                <button
                  className="solid"
                  onClick={() => playTrack(first, songs)}
                >
                  <Play />
                  Play all
                </button>
              )}
              <button
                disabled={busy}
                className="secondaryAction"
                onClick={() => change("delete")}
              >
                <Trash2 />
                Delete playlist
              </button>
            </div>
          </div>
        </section>
        {retry}
        {available.length > 0 && (
          <form
            className="addTrack"
            onSubmit={(e) => {
              e.preventDefault();
              change(
                "add",
                available.find((t) => String(t.id) === e.target.track.value),
              );
            }}
          >
            <select
              required
              name="track"
              aria-label="Choose a track"
              defaultValue=""
            >
              <option value="">Choose a track</option>
              {available.map((t) => (
                <option value={t.id} key={t.id}>
                  {t.title} — {artistOf(t)}
                </option>
              ))}
            </select>
            <button className="solid" disabled={busy}>
              <Plus />
              Add
            </button>
          </form>
        )}
        {songs.length ? (
          <TrackList songs={songs} remove={(t) => change("remove", t)} />
        ) : (
          <p className="quietBox">
            <Music2 />
            Add your first track to get started.
          </p>
        )}
      </>
    );
  }
  const label = library ? "Library" : kind[0].toUpperCase() + kind.slice(1);
  const liked = extra.map((l) => l.song).filter(Boolean);
  return (
    <>
      {retry}
      <PageTitle
        title={label}
        tag={playlist || library ? "Your music" : "Browse"}
      >
        <Link
          className="solid"
          to={library ? "/createplaylist" : "/create" + kind.slice(0, -1)}
        >
          <Plus />
          New {library ? "playlist" : kind.slice(0, -1)}
        </Link>
      </PageTitle>
      {library && (
        <>
          <h2 className="subTitle">
            <Heart />
            Liked songs
          </h2>
          {liked.length ? (
            <TrackList songs={liked} />
          ) : (
            <Link to="/songs" className="quietBox">
              Find songs to like →
            </Link>
          )}
          <h2 className="subTitle">Playlists</h2>
        </>
      )}
      {!library && items.length > 6 && (
        <input
          className="filterField"
          type="search"
          placeholder={"Filter " + kind}
          aria-label={"Filter " + kind}
          onChange={(e) => filter(e.target.value)}
        />
      )}
      <Cards
        kind={library ? "playlists" : kind}
        items={items.filter((t) =>
          (t.name || "").toLowerCase().includes(query.toLowerCase()),
        )}
      />
    </>
  );
}
