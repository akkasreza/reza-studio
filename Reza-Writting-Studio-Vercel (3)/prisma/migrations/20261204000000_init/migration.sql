CREATE TABLE "User" ("id" TEXT NOT NULL,"email" TEXT NOT NULL,"name" TEXT,"passwordHash" TEXT,"role" TEXT NOT NULL DEFAULT 'USER',"plan" TEXT NOT NULL DEFAULT 'FREE',"createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,"updatedAt" TIMESTAMP(3) NOT NULL,CONSTRAINT "User_pkey" PRIMARY KEY ("id"));
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");
CREATE TABLE "Project" ("id" TEXT NOT NULL,"ownerId" TEXT NOT NULL,"title" TEXT NOT NULL,"kind" TEXT NOT NULL DEFAULT 'html',"content" JSONB NOT NULL,"favorite" BOOLEAN NOT NULL DEFAULT false,"archived" BOOLEAN NOT NULL DEFAULT false,"createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,"updatedAt" TIMESTAMP(3) NOT NULL,CONSTRAINT "Project_pkey" PRIMARY KEY ("id"));
CREATE INDEX "Project_ownerId_updatedAt_idx" ON "Project"("ownerId","updatedAt");
ALTER TABLE "Project" ADD CONSTRAINT "Project_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
CREATE TABLE "ProjectVersion" ("id" TEXT NOT NULL,"projectId" TEXT NOT NULL,"content" JSONB NOT NULL,"createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,CONSTRAINT "ProjectVersion_pkey" PRIMARY KEY ("id"));
CREATE INDEX "ProjectVersion_projectId_createdAt_idx" ON "ProjectVersion"("projectId","createdAt");
ALTER TABLE "ProjectVersion" ADD CONSTRAINT "ProjectVersion_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE CASCADE;
CREATE TABLE "AppSetting" ("key" TEXT NOT NULL,"value" JSONB NOT NULL,"updatedAt" TIMESTAMP(3) NOT NULL,CONSTRAINT "AppSetting_pkey" PRIMARY KEY ("key"));
CREATE TABLE "AuditLog" ("id" TEXT NOT NULL,"actorId" TEXT,"action" TEXT NOT NULL,"targetId" TEXT,"metadata" JSONB,"createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,CONSTRAINT "AuditLog_pkey" PRIMARY KEY ("id"));

CREATE TABLE "AiUsage" ("id" TEXT NOT NULL,"userId" TEXT NOT NULL,"day" TEXT NOT NULL,"count" INTEGER NOT NULL DEFAULT 0,"updatedAt" TIMESTAMP(3) NOT NULL,CONSTRAINT "AiUsage_pkey" PRIMARY KEY ("id"));
CREATE UNIQUE INDEX "AiUsage_userId_day_key" ON "AiUsage"("userId","day");
