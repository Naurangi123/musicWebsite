FROM python:3.12-slim

ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1
ENV MUSIC_PROCESSING_ROOT=/app/processing DJANGO_MEDIA_ROOT=/app/upload
WORKDIR /app
RUN mkdir -p /app/processing/audio /app/processing/video /app/upload
RUN apt-get update && apt-get install -y --no-install-recommends ffmpeg && rm -rf /var/lib/apt/lists/*
COPY userchoice/requirements.txt /tmp/requirements-source.txt
RUN python -c "from pathlib import Path; p=Path('/tmp/requirements-source.txt'); b=p.read_bytes(); Path('/tmp/requirements.txt').write_text(b.decode('utf-16') if b.startswith((b'\xff\xfe', b'\xfe\xff')) else b.decode('utf-8'), encoding='utf-8')" \
    && pip install --no-cache-dir -r /tmp/requirements.txt mutagen==1.47.0
COPY userchoice/ /app/
RUN DJANGO_SECRET_KEY=build-only DATABASE_URL=sqlite:////tmp/build.sqlite3 DATABASE_SSL_REQUIRE=false python manage.py collectstatic --noinput
COPY userchoice/docker-entrypoint.sh /entrypoint.sh
RUN sed -i 's/\r$//' /entrypoint.sh && chmod +x /entrypoint.sh
EXPOSE 8000
ENTRYPOINT ["/entrypoint.sh"]
CMD ["gunicorn", "userchoice.wsgi:application", "--bind", "0.0.0.0:8000", "--workers", "2"]
