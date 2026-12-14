-- Our own copy of an applied generated cover (S3 key) and its prompt
ALTER TABLE "managed_playlists" ADD COLUMN "coverKey" VARCHAR(255),
ADD COLUMN "coverPrompt" TEXT;
