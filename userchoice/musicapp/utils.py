from pathlib import Path

from django.core.files import File
from django.db import transaction

from .models import Artist, Song


def save_song_from_file(song_info, audio_path, user=None, session=None):
    """Save a supplied audio file and its metadata. Return (song, created)."""
    title = (song_info.get("title") or "").strip()
    artists = song_info.get("artist")
    if isinstance(artists, (list, tuple)):
        artists = next((name.strip() for name in artists if isinstance(name, str) and name.strip()), "")
    else:
        artists = artists.strip() if isinstance(artists, str) else ""
    if not title or len(title) > 200 or not artists or len(artists) > 200:
        raise ValueError("A title and primary artist of at most 200 characters are required.")
    owner = user if user and user.is_authenticated else None
    if owner is None and session is None:
        raise ValueError("A user or Django session is required.")

    path = Path(audio_path)
    if not path.is_file():
        raise FileNotFoundError(path)
    genre = song_info.get("genre")
    if isinstance(genre, (list, tuple)):
        genre = next(iter(genre), None)

    with transaction.atomic():
        artist = Artist.objects.filter(name__iexact=artists).order_by("pk").first()
        if artist is None:
            artist = Artist.objects.create(name=artists)
        existing = Song.objects.filter(title__iexact=title, artist=artist).order_by("pk").first()
        if existing:
            return existing, False
        song = Song(title=title, artist=artist, user=owner, genre=(genre or "")[:100] or None,
                    duration=song_info.get("duration"), song_cover_url=song_info.get("song_cover_url"))
        with path.open("rb") as audio:
            song.audio.save(path.name, File(audio), save=False)
        song.save()
        if owner is None:
            pending = list(session.get("pending_song_ids", []))
            pending.append(song.pk)
            session["pending_song_ids"] = pending
        return song, True


def assign_session_songs(session, user):
    """Assign only songs created in this guest session after login."""
    if not user.is_authenticated:
        return 0
    ids = session.get("pending_song_ids", [])
    count = Song.objects.filter(pk__in=ids, user__isnull=True).update(user=user)
    session.pop("pending_song_ids", None)
    return count
