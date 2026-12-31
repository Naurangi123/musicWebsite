import { useState, useEffect, useRef } from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import {
  Play,
  Pause,
  ChevronLeft,
  ChevronRight,
  Shuffle,
  ArrowUpRight,
  AudioLines,
} from "lucide-react";
import api from "../services/api";
import Artwork from "../components/Artwork";
import { usePlayer, artistOf } from "../context/PlayerContext";
import {
  recentPlayed,
  featuredPlaylist,
  getTopAlbum,
} from "../services/apiServices";

function Rail({ title, items, render }) {
  const ref = useRef(null);
  const [overflow, setOverflow] = useState(false);
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const observer = new ResizeObserver(() => {
      setOverflow(node.scrollWidth > node.clientWidth + 1);
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, [items.length]);
  if (!items.length) return null;
  function scroll(dir) {
    ref.current.scrollBy({
      left: dir * ref.current.clientWidth * 0.82,
      behavior: "smooth",
    });
  }
  return (
    <section className="rail">
      <div className="sectionTitle">
        <h2>{title}</h2>
        {overflow && (
          <>
            <button aria-label={"Previous " + title} onClick={() => scroll(-1)}>
              <ChevronLeft />
            </button>
            <button aria-label={"Next " + title} onClick={() => scroll(1)}>
              <ChevronRight />
            </button>
          </>
        )}
      </div>
      <div
        className="strip"
        style={{ "--count": Math.max(4, items.length) }}
        ref={ref}
      >
        {items.map(render)}
      </div>
    </section>
  );
}
function shuffle(list) {
  const result = list.slice();
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}
export default function Home() {
  const { pathname } = useLocation();
  const home = pathname === "/";
  const [params, setParams] = useSearchParams();
  const [songs, setSongs] = useState(null),
    [retry, setRetry] = useState(0),
    [failed, fail] = useState(false);
  const [personal, setPersonal] = useState([[], [], []]);
  const [limit, setLimit] = useState(30);
  const { currentTrack, isPlaying, playTrack, togglePlay } = usePlayer();
  const signed = !!sessionStorage.getItem("token");
  useEffect(() => {
    const c = new AbortController();
    fail(false);
    api
      .get("/songs/", { signal: c.signal, timeout: 90000 })
      .then(({ data }) =>
        setSongs(Array.isArray(data) ? data : data.results || []),
      )
      .catch(() => {
        if (!c.signal.aborted) fail(true);
      });
    return () => c.abort();
  }, [retry]);
  useEffect(() => {
    if (!home || !signed) return;
    let active = true;
    Promise.allSettled([
      recentPlayed(),
      featuredPlaylist(),
      getTopAlbum(),
    ]).then((rs) => {
      if (active)
        setPersonal(
          rs.map(({ value: v }) => (Array.isArray(v) ? v : v?.results || [])),
        );
    });
    return () => {
      active = false;
    };
  }, [home, signed]);
  const q = params.get("q") || "";
  const searching = pathname === "/search" && !!q.trim();
  const [searchResult, setSearchResult] = useState(null);
  const [searchError, setSearchError] = useState(false);
  useEffect(() => {
    if (!searching) return;
    const controller = new AbortController();
    setSearchResult(null);
    setSearchError(false);
    api.get("/search/", { params: { q }, signal: controller.signal })
      .then(({ data }) => {
        if (!controller.signal.aborted) setSearchResult({ ...data, query: q });
      })
      .catch(() => {
        if (!controller.signal.aborted) setSearchError(true);
      });
    return () => controller.abort();
  }, [searching, q, retry]);
  const currentSearch = searchResult?.query === q ? searchResult : null;
  const catalog = home
    ? [
        ...new Map(
          (songs || []).map((t) => [
            [t.title, artistOf(t), t.duration].join("|"),
            t,
          ]),
        ).values(),
      ]
    : songs || [];
  const list = searching ? currentSearch?.songs || [] : catalog.filter((t) =>
    [t.title, artistOf(t)].join(" ").toLowerCase().includes(q.toLowerCase()),
  );
  const playable = list.filter((t) => t.audio);
  const mix = playable.slice(0, 20);
  const playing = (t) => isPlaying && currentTrack?.id === t.id;
  function choose(t, queue = list) {
    if (currentTrack?.id === t.id) togglePlay();
    else playTrack(t, queue);
  }
  function random() {
    const queue = shuffle(playable);
    playTrack(queue[0], queue);
  }
  function tile(t) {
    return (
      <button
        key={t.id}
        className="tile"
        disabled={!t.audio}
        onClick={() => choose(t)}
        aria-label={(playing(t) ? "Pause " : "Play ") + t.title}
      >
        <div>
          <Artwork track={t} />
          <span>{playing(t) ? <Pause /> : <Play />}</span>
        </div>
        <b>{t.title || "Untitled"}</b>
        <small>{artistOf(t)}</small>
      </button>
    );
  }
  const artists = searching ? currentSearch?.artists || [] : [
    ...new Map(
      list.filter((t) => t.artist?.id).map((t) => [t.artist.id, t.artist]),
    ).values(),
  ];
  const [history, playlists, albums] = personal;
  const recent = Array.from(
    new Set(
      history
        .map((h) =>
          list.find(
            (t) => t.title === h.song_title && artistOf(t) === h.artist_name,
          ),
        )
        .filter(Boolean),
    ),
  );
  return (
    <div className="browse">
      {home && (
        <section className="spotlight">
          <div className="kicker">
            <AudioLines size={18} />
            Featured mix
          </div>
          <h1>After Hours</h1>
          <p>
            {mix.length
              ? mix.length + " tracks · Latest additions"
              : "Musicify selection"}
          </p>
          <div>
            <button
              className="solid"
              disabled={!mix.length}
              onClick={() => choose(mix[0], mix)}
            >
              {playing(mix[0] || {}) ? (
                <>
                  <Pause />
                  Pause
                </>
              ) : (
                <>
                  <Play />
                  Play mix
                </>
              )}
            </button>
            <button
              className="ghost"
              disabled={!playable.length}
              onClick={random}
            >
              <Shuffle />
              Shuffle
            </button>
          </div>
        </section>
      )}
      {searching && searchError ? (
        <div className="empty" role="alert">Couldn’t search music. <button onClick={() => setRetry(retry + 1)}>Try again</button></div>
      ) : searching && !currentSearch ? (
        <div className="empty" role="status">Searching music…</div>
      ) : !searching && failed ? (
        <div className="empty" role="alert">
          Couldn’t load the catalog.{" "}
          <button onClick={() => setRetry(retry + 1)}>Try again</button>
        </div>
      ) : !searching && !songs ? (
        <div role="status" className="empty">
          Loading music…
        </div>
      ) : (
        <>
          {home && (
            <>
              <Rail
                title="New releases"
                items={list.slice(0, 18)}
                render={tile}
              />
              <Rail title="Recently played" items={recent} render={tile} />
              <Rail
                title="Featured playlists"
                items={playlists}
                render={(t) => (
                  <Link className="tile" key={t.id} to={"/playlists/" + t.id}>
                    <Artwork track={t} />
                    <b>{t.name}</b>
                  </Link>
                )}
              />
              {albums.map((a) => (
                <Rail
                  key={a.id}
                  title={a.name}
                  items={a.songs || []}
                  render={tile}
                />
              ))}
            </>
          )}
          {!home && q && (
            <button className="clearQuery" onClick={() => setParams({})}>
              Clear search ×
            </button>
          )}
          <div className="sectionTitle">
            <h2>
              {home
                ? "Explore tracks"
                : q
                  ? "Results for “" + q + "”"
                  : pathname === "/search"
                    ? "Search music"
                    : "All songs"}
            </h2>
            {home ? (
              <Link to="/songs">
                View all <ArrowUpRight size={16} />
              </Link>
            ) : (
              <button
                className="solid"
                disabled={!playable.length}
                onClick={random}
              >
                <Shuffle />
                Shuffle
              </button>
            )}
          </div>
          {searching && currentSearch?.status === "processing" && (
            <div className="empty" role="status">Your search is being processed.</div>
          )}
          {!list.length && (!searching || currentSearch?.status !== "processing") && (
            <div className="empty">
              {q ? "No matches. Try another song or artist." : "No tracks yet."}
            </div>
          )}
          {list.slice(0, home ? 6 : limit).map((t, i) => (
            <div
              className={"songRow " + (playing(t) ? "active" : "")}
              key={t.id}
            >
              <button
                disabled={!t.audio}
                onClick={() => choose(t)}
                aria-label={(playing(t) ? "Pause " : "Play ") + t.title}
              >
                {playing(t) ? <Pause /> : <Play />}
              </button>
              <Artwork track={t} />
              <Link className="meta" to={"/song/" + t.id + "/play"}>
                <b>{t.title || "Untitled"}</b>
                <small>{artistOf(t)}</small>
              </Link>
              <span>{t.duration?.replace(/^00:/, "")}</span>
              <Link aria-label="Song details" to={"/songs/" + t.id}>
                <ArrowUpRight size={18} />
              </Link>
            </div>
          ))}
          {!home && list.length > limit && (
            <button className="more" onClick={() => setLimit(limit + 30)}>
              Show more songs
            </button>
          )}
          <Rail
            title="Artists"
            items={artists}
            render={(a) => (
              <Link
                key={a.id}
                className="tile artistTile"
                to={"/artists/" + a.id}
              >
                <Artwork track={{ ...a, coverImage: a.image_url }} />
                <b>{a.name}</b>
              </Link>
            )}
          />
        </>
      )}
    </div>
  );
}
