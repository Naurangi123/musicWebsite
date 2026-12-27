import React from 'react';

export default function PlaylistCard({ playlist, onAddSong, onAddCollaborator, refreshPlaylists }) {
  return (
    <div className="border rounded p-4 shadow hover:shadow-lg transition relative">
      <h2 className="text-xl font-semibold mb-2">{playlist.name}</h2>

      <p className="mb-3 text-sm studio-muted">
        Owned by: {playlist.owner}
      </p>

      <p className="mb-3 text-sm studio-muted">
        Collaborators: {playlist.collaborators.length}
      </p>

      <div className="mb-3 max-h-48 overflow-auto">
        {playlist.songs.length === 0 && <p className="studio-muted">No songs yet.</p>}
        <ul className="list-disc pl-5 space-y-1">
          {playlist.songs.map(song => (
            <li key={song.id}>{song.song}</li> // Adjust to show song title properly
          ))}
        </ul>
      </div>

      <div className="flex space-x-3">
        <button
          onClick={onAddSong}
          className="text-sm studio-action studio-text px-3 py-1 rounded hover:studio-action transition"
        >
          Add Song
        </button>
        <button
          onClick={onAddCollaborator}
          className="text-sm studio-action studio-text px-3 py-1 rounded hover:studio-action transition"
        >
          Add Collaborator
        </button>
      </div>
    </div>
  );
}
