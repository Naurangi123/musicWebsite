import { useEffect, useState } from "react";
import { useLocation, useParams, Link, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Heart,
  Play,
  Pause,
  Trash2,
  Pencil,
  Plus,
  MessageCircle,
} from "lucide-react";
import api from "../services/api";
import Artwork from "../components/Artwork";
import { usePlayer, artistOf } from "../context/PlayerContext";
import { PageTitle, TrackList, trackCount } from "./Collection";

function Discussion({ id, user }) {
  const [meta, set] = useState(null),
    [version, refresh] = useState(0),
    [error, fail] = useState(""),
    [busy, wait] = useState(false);
  const url = "/songs/" + id + "/";
  useEffect(() => {
    let active = true;
    Promise.all([
      api.get(url + "comments/"),
      api.get(url + "like/"),
      api.get("/playlists/"),
    ])
      .then((rs) => {
        if (active) set(rs.map((r) => r.data));
      })
      .catch(() => {
        if (active) fail("Could not load track activity.");
      });
    return () => {
      active = false;
    };
  }, [url, version]);
  async function send(action, form) {
    wait(true);
    fail("");
    try {
      await action();
      form?.reset();
      refresh((v) => v + 1);
    } catch {
      fail("Could not save that change. Please try again.");
    } finally {
      wait(false);
    }
  }
  if (!meta) return <p role="status">{error || "Loading activity…"}</p>;
  const [comments, likes, playlists] = meta,
    liked = likes.some((l) => l.user?.id === user.id);
  const options = playlists.filter(
    (p) => !p.songs.some((s) => String(s.id) === id),
  );
  return (
    <section className="discussion">
      <div className="actions">
        <button
          className="secondaryAction"
          aria-pressed={liked}
          disabled={busy}
          onClick={() =>
            send(() =>
              liked
                ? api.delete(url + "like/")
                : api.post(url + "like/", { song: id }),
            )
          }
        >
          <Heart fill={liked ? "currentColor" : "none"} />
          {liked ? "Liked" : "Like"} · {likes.length}
        </button>
        <Link className="secondaryAction" to="/createplaylist">
          <Plus />
          New playlist
        </Link>
      </div>
      {options.length > 0 && (
        <form
          className="addTrack"
          onSubmit={(e) => {
            e.preventDefault();
            const form = e.currentTarget;
            send(
              () =>
                api.put("/playlists/" + form.listId.value + "/add-song/", {
                  song_id: Number(id),
                }),
              form,
            );
          }}
        >
          <select
            name="listId"
            aria-label="Choose playlist"
            required
            defaultValue=""
          >
            <option value="">Choose playlist</option>
            {options.map((p) => (
              <option value={p.id} key={p.id}>
                {p.name}
              </option>
            ))}
          </select>
          <button className="solid" disabled={busy}>
            Add song
          </button>
        </form>
      )}
      {error && <p role="alert">{error}</p>}
      <h2 className="subTitle">
        <MessageCircle />
        Comments · {comments.length}
      </h2>
      <form
        className="addTrack"
        onSubmit={(e) => {
          e.preventDefault();
          const form = e.currentTarget;
          send(
            () =>
              api.post(url + "comments/", {
                song: id,
                content: form.comment.value.trim(),
              }),
            form,
          );
        }}
      >
        <input
          name="comment"
          aria-label="Comment"
          required
          placeholder="Write a comment"
          pattern=".*\S.*"
        />
        <button className="solid" disabled={busy}>
          Post
        </button>
      </form>
      {comments.map((c) => (
        <article key={c.id}>
          <b>{c.user?.username}</b>
          <p>{c.content}</p>
        </article>
      ))}
    </section>
  );
}
export default function Detail() {
  const { id } = useParams(),
    path = useLocation().pathname,
    nav = useNavigate();
  const artist = path.startsWith("/artists"),
    album = path.startsWith("/albums"),
    song = !artist && !album;
  const kind = artist ? "artist" : album ? "album" : "song",
    base = "/" + kind + "s",
    url = base + "/" + id + "/";
  const { currentTrack, isPlaying, playTrack, togglePlay, close } = usePlayer();
  const [data, set] = useState(null),
    [edit, open] = useState(false),
    [error, fail] = useState(""),
    [busy, wait] = useState(false);
  useEffect(() => {
    let live = true;
    Promise.all([
      api.get(url),
      api.get("/account/user/"),
      api.get("/songs/"),
      artist ? null : api.get("/artists/"),
    ])
      .then((rs) => {
        if (live) set(rs.map((r) => r?.data || []));
      })
      .catch(() => {
        if (live) fail("Unable to load this " + kind + ".");
      });
    return () => {
      live = false;
    };
  }, [url, artist, kind]);
  const back = (
    <Link className="backLink" to={base}>
      <ArrowLeft />
      Back to {kind}s
    </Link>
  );
  if (!data)
    return (
      <>
        {back}
        <p className="quietBox">{error || "Loading…"}</p>
      </>
    );
  const [item, user, all, artists] = data;
  const tracks = song
    ? all
    : album
      ? item.songs
      : all.filter((t) => t.artist?.id === item.id);
  const first = song ? item : tracks.find((t) => t.audio),
    same = currentTrack?.id === first?.id;
  const allowed = !song || item.user === user.id;
  async function update(e) {
    e.preventDefault();
    wait(true);
    fail("");
    const form = new FormData(e.currentTarget);
    if (!form.get("audio")?.size) form.delete("audio");
    try {
      const r = await api.put(url, form);
      set([r.data, user, all, artists]);
      open(false);
    } catch (err) {
      fail(
        err.response?.status === 403
          ? "Your account cannot edit this item."
          : "Unable to save changes. Check the fields and try again.",
      );
    } finally {
      wait(false);
    }
  }
  async function remove() {
    if (!window.confirm("Delete this " + kind + "?")) return;
    try {
      await api.delete(url);
      if (song && same) close();
      nav(base, { replace: true });
    } catch {
      fail("Could not delete this " + kind + ". Check your permissions.");
    }
  }
  return (
    <>
      {back}
      <section className={"collectionHero " + (artist ? "portrait" : "")}>
        <Artwork track={{ ...item, coverImage: item.image_url }} />
        <div>
          <PageTitle
            tag={
              song
                ? [item.genre || "Track", item.duration]
                    .filter(Boolean)
                    .join(" · ")
                : kind + " · " + trackCount(tracks.length)
            }
            title={item.title || item.name}
          />
          {artist ? (
            <p>
              {item.nationality} {item.bio}
            </p>
          ) : (
            <Link to={"/artists/" + item.artist?.id}>{artistOf(item)}</Link>
          )}
          {album && <p>{item.release_date}</p>}
          {artist && (
            <div className="actions">
              {Object.entries({ ...item.social_media, Website: item.website })
                .filter(([, v]) => /^https?:\/\//i.test(v))
                .map(([k, v]) => (
                  <a key={k} href={v} target="_blank" rel="noreferrer">
                    {k}
                  </a>
                ))}
            </div>
          )}
          <div className="actions">
            {first?.audio && (
              <button
                className="solid"
                onClick={() => (same ? togglePlay() : playTrack(first, tracks))}
              >
                {same && isPlaying ? (
                  <>
                    <Pause />
                    Pause
                  </>
                ) : (
                  <>
                    <Play />
                    Play
                  </>
                )}
              </button>
            )}
            {allowed && (
              <button className="secondaryAction" onClick={() => open(!edit)}>
                <Pencil />
                {edit ? "Cancel" : "Edit"}
              </button>
            )}
          </div>
        </div>
      </section>
      {error && (
        <p role="alert" className="studio-error">
          {error}
        </p>
      )}
      {edit && (
        <form className="editor" onSubmit={update}>
          <label>
            {song ? "Title" : "Name"}
            <input
              required
              name={song ? "title" : "name"}
              defaultValue={item.title || item.name}
            />
          </label>
          {!artist && (
            <label>
              Artist
              <select name="artist_id" defaultValue={item.artist?.id}>
                {artists.map((a) => (
                  <option value={a.id} key={a.id}>
                    {a.name}
                  </option>
                ))}
              </select>
            </label>
          )}
          {artist && (
            <>
              <label>
                Bio
                <textarea name="bio" defaultValue={item.bio} />
              </label>
              <label>
                Website
                <input type="url" name="website" defaultValue={item.website} />
              </label>
              <label>
                Nationality
                <input name="nationality" defaultValue={item.nationality} />
              </label>
            </>
          )}
          {album && (
            <label>
              Release date
              <input
                type="date"
                name="release_date"
                defaultValue={item.release_date}
              />
            </label>
          )}
          {song && (
            <>
              <label>
                Genre
                <input name="genre" defaultValue={item.genre} />
              </label>
              <label>
                Replace audio
                <input type="file" accept="audio/*" name="audio" />
              </label>
            </>
          )}
          <label>
            Image URL
            <input
              type="url"
              name={
                artist
                  ? "image_url"
                  : song
                    ? "song_cover_url"
                    : "cover_image_url"
              }
              defaultValue={
                item.image_url || item.song_cover_url || item.cover_image_url
              }
            />
          </label>
          <div className="actions">
            <button disabled={busy} type="submit" className="solid">
              Save changes
            </button>
            <button type="button" className="secondaryAction" onClick={remove}>
              <Trash2 />
              Delete
            </button>
          </div>
        </form>
      )}
      {song ? (
        <Discussion id={id} user={user} />
      ) : tracks.length ? (
        <TrackList songs={tracks} />
      ) : (
        <p className="quietBox">No tracks yet.</p>
      )}
    </>
  );
}
