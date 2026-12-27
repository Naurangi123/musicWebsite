import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { apiUrl } from "../services/api";
import AutoColorCycle from "../components/ColorCycle";
import axios from "axios";

export default function SongPage() {
  const [error, setError] = useState(null);
  const [songData, setSongData] = useState({
    title: "",
    song_cover_url: "",
    artist_id: "",
    audio: null,
    genre: "Pop",
  });
  const [artists, setArtists] = useState([]);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchArtists = async () => {
      const token = sessionStorage.getItem("token");
      if (!token) return;
      try {
        const response = await axios.get(apiUrl + "/artists/", {
          headers: {
            Authorization: `Token ${token}`,
          },
        });
        setArtists(response.data);
      } catch (error) {
        setError("Failed to load artists: " + error.message);
      }
    };

    fetchArtists();
  }, []);

  const handleInputChange = (e) => {
    const { name, value, type, files } = e.target;
    if (type === "file") {
      setSongData((prevDetails) => ({
        ...prevDetails,
        [name]: files[0],
      }));
    } else {
      setSongData((prevDetails) => ({
        ...prevDetails,
        [name]: value,
      }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    const token = sessionStorage.getItem("token");
    if (!token) return;

    const formData = new FormData();
    for (let key in songData) {
      formData.append(key, songData[key]);
    }

    try {
      await axios.post(apiUrl + "/songs/", formData, {
        headers: {
          "Content-Type": "multipart/form-data",
          Authorization: `Token ${token}`,
        },
      });
      alert("Successfully created Song:");
      navigate("/songs");
    } catch (error) {
      setError(error.response?.data?.detail || "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  if (error)
    return (
      <p className="studio-error font-semibold text-center mt-4">Error: {error}</p>
    );

  return (
    <div className="flex items-center justify-center min-h-screen studio-panel    px-4">
      <div className="studio-panel p-8 rounded-xl shadow-2xl w-full max-w-xl">
        <h2 className="text-3xl font-bold studio-text mb-6 text-center tracking-wide">
          🎵 Upload a New Song
        </h2>
        <form onSubmit={handleSubmit} encType="multipart/form-data" className="space-y-5">
          <div>
            <label className="text-sm font-medium studio-muted">Title</label>
            <input
              type="text"
              name="title"
              value={songData.title}
              onChange={handleInputChange}
              className="w-full mt-1 p-3 studio-panel studio-text rounded-lg outline-none focus:ring-2 focus:studio-focus"
              placeholder="Song title"
              required
            />
          </div>

          <div>
            <label className="text-sm font-medium studio-muted">Genre</label>
            <input
              type="text"
              name="genre"
              value={songData.genre}
              onChange={handleInputChange}
              className="w-full mt-1 p-3 studio-panel studio-text rounded-lg outline-none focus:ring-2 focus:studio-focus"
              placeholder="e.g. Pop, Rock, Jazz"
              required
            />
          </div>
            <AutoColorCycle/>
          <div>
            <label className="text-sm font-medium studio-muted">Artist</label>
            <select
              name="artist_id"
              value={songData.artist_id}
              onChange={handleInputChange}
              className="w-full mt-1 p-3 studio-panel studio-text rounded-lg outline-none focus:ring-2 focus:studio-focus"
              required
            >
              <option value="">Select Artist</option>
              {artists.map((artist) => (
                <option key={artist.id} value={artist.id}>
                  {artist.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-sm font-medium studio-muted">Audio File</label>
            <input
              type="file"
              name="audio"
              accept="audio/*"
              onChange={handleInputChange}
              className="w-full mt-1 p-3 studio-panel studio-text rounded-lg outline-none file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:studio-action file:studio-text hover:file:studio-action"
              required
            />
          </div>

          <div>
            <label className="text-sm font-medium studio-muted">Cover Image URL</label>
            <input
              type="text"
              name="song_cover_url"
              value={songData.song_cover_url}
              onChange={handleInputChange}
              className="w-full mt-1 p-3 studio-panel studio-text rounded-lg outline-none focus:ring-2 focus:studio-focus"
              placeholder="https://example.com/image.jpg"
              required
            />
          </div>

          <button
            type="submit"
            className={`w-full py-3 rounded-lg studio-text font-bold transition-all ${
              loading
                ? "studio-raised cursor-not-allowed"
                : "studio-panel    hover:"
            }`}
            disabled={loading}
          >
            {loading ? "Uploading..." : "Upload Song"}
          </button>
        </form>
      </div>
    </div>
  );
}
