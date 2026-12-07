-- CreateTable
CREATE TABLE "action_logs" (
    "id" UUID NOT NULL DEFAULT uuidv7(),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "request_id" VARCHAR(128) NOT NULL,
    "method" VARCHAR(10) NOT NULL,
    "route" TEXT NOT NULL,
    "status_code" SMALLINT NOT NULL,
    "duration_ms" INTEGER NOT NULL,
    "platform" TEXT,
    "device_model" TEXT,
    "app_version" TEXT,
    "ip" INET,
    "user_id" UUID,
    "device_id" UUID,

    CONSTRAINT "action_logs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "action_logs_created_at_idx" ON "action_logs"("created_at");

-- CreateIndex
CREATE INDEX "action_logs_user_id_created_at_idx" ON "action_logs"("user_id", "created_at");
