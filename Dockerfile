# The Coven Hall, hosted build (Render free web service).
# Binary assets (fonts, demo photos, map art) travel as base64 text in deploy/assets/, so the repo stays text-only.
FROM oven/bun:1

WORKDIR /app

COPY package.json bun.lock* ./
RUN bun install --frozen-lockfile

COPY . .
RUN cat deploy/assets/part-* | base64 -d | tar xz -C /app \
 && NODE_OPTIONS=--max-old-space-size=400 bun run build \
 && mkdir -p /app/var && chown -R bun:bun /app && chmod 0777 /app/var && chmod +x deploy/start.sh

ENV NODE_ENV=production
ENV BURROW_HOST=0.0.0.0
ENV BURROW_TZ=America/Los_Angeles
ENV BURROW_FAMILY_CONFIG=/app/deploy/family.json
ENV BURROW_TRUST_PROXY=1
ENV BURROW_WALL_NETS=127.0.0.1,::1
ENV PORT=7860
ENV COVEN_PUBLIC_WALL=1
ENV BURROW_CAL_WORK_LABEL=Daddy

EXPOSE 7860

USER bun

CMD ["sh", "deploy/start.sh"]
