from django.core.files.storage import FileSystemStorage, default_storage
from django.core.management.base import BaseCommand, CommandError
from storages.backends.s3 import S3Storage

from authApp.models import UserProfile
from musicapp.models import Playlist, Song


class Command(BaseCommand):
    help = "Copy referenced files from MEDIA_ROOT into musicify without changing database rows."

    def add_arguments(self, parser):
        parser.add_argument("--apply", action="store_true", help="Upload missing objects")
        parser.add_argument("--create-bucket", action="store_true")

    def handle(self, *args, **options):
        local = FileSystemStorage()
        remote = default_storage
        if not isinstance(remote, S3Storage) or remote.bucket_name != "musicify":
            raise CommandError("Configure SUPABASE_S3 settings before migrating.")
        if options["create_bucket"]:
            if not options["apply"]:
                raise CommandError("Creating the bucket requires --apply")
            client = remote.connection.meta.client
            if "musicify" not in [b["Name"] for b in client.list_buckets()["Buckets"]]:
                client.create_bucket(Bucket="musicify")
        missing = 0
        for model, field in ((Song, "audio"), (Playlist, "cover_image"), (UserProfile, "user_picture")):
            names = model.objects.values_list(field, flat=True).distinct()
            for name in names.iterator():
                if not name or remote.exists(name):
                    continue
                if not local.exists(name) or not local.size(name):
                    self.stderr.write(f"Missing or empty file: {name}")
                    missing += 1
                    continue
                if not options["apply"]:
                    self.stdout.write(f"Would copy {name}")
                    continue
                with local.open(name) as source:
                    saved = remote.save(name, source)
                if saved != name or remote.size(name) != local.size(name):
                    raise CommandError(f"Failed to verify {name}")
                self.stdout.write(f"Copied {name}")
        if missing:
            raise CommandError(f"{missing} files require recovery from backup or re-upload.")
        self.stdout.write("Media check complete.")
