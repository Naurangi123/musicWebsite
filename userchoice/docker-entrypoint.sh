#!/bin/sh
set -e
python manage.py migrate --noinput
if [ -n "$SUPABASE_S3_ENDPOINT" ]; then
python manage.py shell <<'PY'
from pathlib import Path
from hashlib import sha256
from django.core.files import File
from django.core.files.storage import default_storage as storage
from musicapp.models import Song
song = Song.objects.filter(pk=1).first()
if song and song.audio.name and song.audio.name.endswith("_beUggIZ.m4a"):
    key = song.audio.name
    if not storage.exists(key):
        source = next(Path("upload/songs").glob("*_dnJ4j29.m4a"))
        if sha256(source.read_bytes()).hexdigest() != "faeee60675b6085d650c1c928672dc9e809b090f9aaba5054d3a28698dd28ff1":
            raise ValueError("Unexpected source")
        with source.open("rb") as fp:
            saved = storage.save(key, File(fp))
        if saved != key or storage.size(key) != source.stat().st_size:
            raise ValueError("Storage migration verification failed")
        print("Verified migrated track")
PY
fi
exec "$@"
