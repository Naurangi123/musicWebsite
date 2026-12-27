import { useState, useEffect } from "react";
import { useLocation, useNavigate, Link } from "react-router-dom";
import { ArrowLeft, Plus } from "lucide-react";
import { PageTitle } from "./Collection";
import api from "../services/api";
const endpoints = {
  artist: "artist/create",
  song: "songs",
  album: "albums",
  playlist: "playlists/create",
};
export default function Create() {
  const kind = useLocation().pathname.slice(7).replace(/\/$/, ""),
    nav = useNavigate();
  const song = kind === "song",
    album = kind === "album",
    playlist = kind === "playlist";
  const [artists, setArtists] = useState([]),
    [error, fail] = useState(""),
    [busy, setBusy] = useState(false);
  useEffect(() => {
    if (song || album)
      api
        .get("/artists/")
        .then((r) => setArtists(r.data.results || r.data))
        .catch(() => fail("Artists could not be loaded. Refresh to retry."));
  }, [song, album]);
  async function save(e) {
    e.preventDefault();
    if (busy) return;
    const data = new FormData(e.currentTarget);
    if (kind === "artist") {
      const social = {};
      for (const key of ["instagram", "facebook", "twitter"]) {
        if (data.get(key)) social[key] = data.get(key);
        data.delete(key);
      }
      data.set("social_media", JSON.stringify(social));
    }
    for (const [key, v] of Array.from(data))
      if (v === "" || (v instanceof File && !v.size)) data.delete(key);
    setBusy(true);
    fail("");
    try {
      const { data: created } = await api.post(
        "/" + endpoints[kind] + "/",
        data,
      );
      nav("/" + kind + "s" + (playlist && created.id ? "/" + created.id : ""));
    } catch (err) {
      const d = err.response?.data;
      fail(
        err.response?.status === 403
          ? "Your account does not have permission to do this."
          : d && typeof d === "object"
            ? Object.entries(d)
                .map(([k, v]) => k + " — " + v)
                .join(" ")
            : "Could not save. Please try again.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="formPage">
      <Link className="backLink" to={"/" + kind + "s"}>
        <ArrowLeft size={16} />
        Back to {kind}s
      </Link>
      <PageTitle tag="Your music" title={"New " + kind} />
      <form className="editor" onSubmit={save}>
        <label>
          {song ? "Song title" : "Name"}
          <input
            name={song ? "title" : "name"}
            required
            maxLength="200"
            pattern=".*\S.*"
            placeholder={"Enter " + kind + " name"}
          />
        </label>
        {(song || album) && (
          <label>
            Artist
            <select name="artist_id" required defaultValue="">
              <option value="">Select an artist</option>
              {artists.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>
            <Link to="/createartist">Create an artist</Link>
          </label>
        )}
        {song && (
          <>
            <label>
              Audio file
              <input type="file" required name="audio" accept="audio/*" />
            </label>
            <label>
              Genre
              <input name="genre" maxLength="100" placeholder="Optional" />
            </label>
          </>
        )}
        {album && (
          <label>
            Release date
            <input name="release_date" required type="date" />
          </label>
        )}
        {(album || song) && (
          <label>
            Cover image URL
            <input
              name={song ? "song_cover_url" : "cover_image_url"}
              type="url"
              placeholder="https://…"
            />
          </label>
        )}
        {playlist && (
          <>
            <label>
              Cover image
              <input type="file" name="cover_image" accept="image/*" />
            </label>
            <label className="switchLine">
              Public playlist
              <input type="checkbox" name="is_public" value="true" />
            </label>
          </>
        )}
        {kind === "artist" && (
          <>
            <label>
              Biography
              <textarea rows="3" name="bio" maxLength="250" />
            </label>
            <label>
              Nationality
              <input name="nationality" maxLength="100" />
            </label>
            {["image_url", "website", "instagram", "facebook", "twitter"].map(
              (key) => (
                <label key={key}>
                  {key === "image_url"
                    ? "Artist image URL"
                    : key[0].toUpperCase() + key.slice(1)}
                  <input name={key} type="url" placeholder="https://…" />
                </label>
              ),
            )}
          </>
        )}
        {error && (
          <p role="alert" className="studio-error">
            {error}
          </p>
        )}
        <button type="submit" disabled={busy} className="solid">
          <Plus />
          {busy ? "Saving…" : "Create " + kind}
        </button>
      </form>
    </div>
  );
}
