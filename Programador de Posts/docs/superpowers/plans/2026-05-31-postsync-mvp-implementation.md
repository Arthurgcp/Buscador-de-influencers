# PostSync MVP Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the PostSync Phase 1 MVP for TikTok, Instagram, YouTube, and Facebook with short-video publishing plus Meta multi-format support.

**Architecture:** Create a Next.js App Router application with a connector-based publishing core. Keep provider APIs behind typed connector interfaces so the MVP can ship with testable validation, OAuth scaffolding, mocked publishing, and later replacement with live API calls without changing the product flow.

**Tech Stack:** Next.js, TypeScript, Tailwind CSS, Supabase Postgres/Auth, Supabase Storage or Cloudflare R2 adapter, Trigger.dev or Inngest job adapter, Vitest, Testing Library, Zod.

---

## File Structure

- `package.json`: npm/bun scripts, app dependencies, test dependencies.
- `src/app/layout.tsx`: root app shell.
- `src/app/page.tsx`: publishing workspace entry screen.
- `src/app/accounts/page.tsx`: connected social accounts screen.
- `src/app/calendar/page.tsx`: scheduled queue screen.
- `src/app/posts/[id]/page.tsx`: post detail and target statuses.
- `src/app/api/posts/route.ts`: create/list posts API.
- `src/app/api/uploads/route.ts`: create signed upload records.
- `src/app/api/oauth/[platform]/start/route.ts`: begin provider OAuth.
- `src/app/api/oauth/[platform]/callback/route.ts`: finish provider OAuth.
- `src/app/api/jobs/publish/route.ts`: job entrypoint for scheduled publish work.
- `src/components/app-shell.tsx`: navigation and responsive layout.
- `src/components/composer/composer.tsx`: post composer UI.
- `src/components/composer/platform-targets.tsx`: compatibility and target selection UI.
- `src/components/composer/media-picker.tsx`: media attachment UI.
- `src/components/status/status-badge.tsx`: shared target status display.
- `src/lib/domain/content.ts`: platform, format, status, and compatibility rules.
- `src/lib/domain/post-schema.ts`: Zod schemas for post creation and target options.
- `src/lib/security/token-crypto.ts`: token encryption/decryption.
- `src/lib/db/schema.sql`: canonical Postgres schema for Phase 1.
- `src/lib/db/types.ts`: TypeScript row types used by services.
- `src/lib/connectors/types.ts`: shared connector interface.
- `src/lib/connectors/index.ts`: connector registry.
- `src/lib/connectors/tiktok.ts`: TikTok connector validation and mocked publish.
- `src/lib/connectors/instagram.ts`: Instagram connector validation and mocked publish.
- `src/lib/connectors/youtube.ts`: YouTube connector validation and mocked publish.
- `src/lib/connectors/facebook.ts`: Facebook connector validation and mocked publish.
- `src/lib/services/post-service.ts`: create post, media, and target records.
- `src/lib/services/publish-service.ts`: fan-out and target status transitions.
- `src/lib/jobs/publish-post.ts`: publish job orchestration.
- `tests/domain/content.test.ts`: compatibility matrix tests.
- `tests/domain/post-schema.test.ts`: post input validation tests.
- `tests/security/token-crypto.test.ts`: encryption tests.
- `tests/connectors/*.test.ts`: connector validation tests.
- `tests/services/post-service.test.ts`: post creation tests.
- `tests/services/publish-service.test.ts`: fan-out tests.
- `tests/api/posts.test.ts`: API contract tests.
- `docs/superpowers/specs/2026-05-31-postsync-mvp-design.md`: approved design source.

---

### Task 1: Scaffold the Next.js Project

**Files:**
- Create: `package.json`
- Create: `next.config.ts`
- Create: `tsconfig.json`
- Create: `postcss.config.mjs`
- Create: `tailwind.config.ts`
- Create: `src/app/layout.tsx`
- Create: `src/app/page.tsx`
- Create: `src/app/globals.css`

- [ ] **Step 1: Create the app scaffold**

Run:

```powershell
bunx create-next-app@latest . --ts --tailwind --eslint --app --src-dir --import-alias "@/*"
```

Expected: Next.js files are created in the current folder, including `src/app/page.tsx`.

- [ ] **Step 2: Install test and validation dependencies**

Run:

```powershell
bun add zod lucide-react
bun add -d vitest @vitejs/plugin-react jsdom @testing-library/react @testing-library/jest-dom @testing-library/user-event
```

Expected: `package.json` contains `zod`, `lucide-react`, `vitest`, Testing Library packages, `jsdom`, and `@vitejs/plugin-react`.

- [ ] **Step 3: Add test scripts**

Modify `package.json` scripts to include:

```json
{
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "lint": "next lint",
    "test": "vitest run",
    "test:watch": "vitest"
  }
}
```

- [ ] **Step 4: Create Vitest config**

Create `vitest.config.ts`:

```ts
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react()],
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: ["./vitest.setup.ts"]
  },
  resolve: {
    alias: {
      "@": new URL("./src", import.meta.url).pathname
    }
  }
});
```

Create `vitest.setup.ts`:

```ts
import "@testing-library/jest-dom/vitest";
```

- [ ] **Step 5: Verify scaffold**

Run:

```powershell
bun run test
bun run build
```

Expected: Tests run with zero tests found or pass; build completes successfully.

- [ ] **Step 6: Commit**

```powershell
git add package.json bun.lock next.config.ts tsconfig.json postcss.config.mjs tailwind.config.ts vitest.config.ts vitest.setup.ts src
git commit -m "chore: scaffold postsync app"
```

---

### Task 2: Define Domain Types and Compatibility Rules

**Files:**
- Create: `src/lib/domain/content.ts`
- Create: `tests/domain/content.test.ts`

- [ ] **Step 1: Write failing compatibility tests**

Create `tests/domain/content.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import {
  getCompatiblePlatforms,
  isFormatSupported,
  platformsForPhaseOne
} from "@/lib/domain/content";

describe("content compatibility", () => {
  it("enables all phase-one platforms for short video", () => {
    expect(getCompatiblePlatforms("short_video")).toEqual([
      "tiktok",
      "instagram",
      "youtube",
      "facebook"
    ]);
  });

  it("enables only Instagram and Facebook for carousel", () => {
    expect(getCompatiblePlatforms("carousel")).toEqual(["instagram", "facebook"]);
  });

  it("enables only Facebook for text and link posts", () => {
    expect(getCompatiblePlatforms("text")).toEqual(["facebook"]);
    expect(getCompatiblePlatforms("link")).toEqual(["facebook"]);
  });

  it("checks a platform-format pair", () => {
    expect(isFormatSupported("tiktok", "carousel")).toBe(false);
    expect(isFormatSupported("instagram", "single_image")).toBe(true);
    expect(isFormatSupported("youtube", "video")).toBe(true);
  });

  it("keeps Phase 1 platform order stable", () => {
    expect(platformsForPhaseOne).toEqual([
      "tiktok",
      "instagram",
      "youtube",
      "facebook"
    ]);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run:

```powershell
bun run test tests/domain/content.test.ts
```

Expected: FAIL because `src/lib/domain/content.ts` does not exist.

- [ ] **Step 3: Implement domain content module**

Create `src/lib/domain/content.ts`:

```ts
export const platformsForPhaseOne = [
  "tiktok",
  "instagram",
  "youtube",
  "facebook"
] as const;

export const contentFormats = [
  "short_video",
  "video",
  "single_image",
  "carousel",
  "story",
  "text",
  "link"
] as const;

export const targetStatuses = [
  "queued",
  "scheduled",
  "publishing",
  "published",
  "failed",
  "cancelled"
] as const;

export type Platform = (typeof platformsForPhaseOne)[number];
export type ContentFormat = (typeof contentFormats)[number];
export type TargetStatus = (typeof targetStatuses)[number];

export const formatCompatibility: Record<ContentFormat, readonly Platform[]> = {
  short_video: ["tiktok", "instagram", "youtube", "facebook"],
  video: ["youtube", "facebook"],
  single_image: ["instagram", "facebook"],
  carousel: ["instagram", "facebook"],
  story: ["instagram", "facebook"],
  text: ["facebook"],
  link: ["facebook"]
};

export function getCompatiblePlatforms(format: ContentFormat): Platform[] {
  return [...formatCompatibility[format]];
}

export function isFormatSupported(
  platform: Platform,
  format: ContentFormat
): boolean {
  return formatCompatibility[format].includes(platform);
}
```

- [ ] **Step 4: Run tests**

Run:

```powershell
bun run test tests/domain/content.test.ts
```

Expected: PASS.

- [ ] **Step 5: Commit**

```powershell
git add src/lib/domain/content.ts tests/domain/content.test.ts
git commit -m "feat: add content compatibility rules"
```

---

### Task 3: Add Post Creation Schemas

**Files:**
- Create: `src/lib/domain/post-schema.ts`
- Create: `tests/domain/post-schema.test.ts`

- [ ] **Step 1: Write failing schema tests**

Create `tests/domain/post-schema.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { createPostInputSchema } from "@/lib/domain/post-schema";

describe("createPostInputSchema", () => {
  it("accepts a short video post for all Phase 1 platforms", () => {
    const result = createPostInputSchema.safeParse({
      contentFormat: "short_video",
      captionBase: "New launch",
      scheduledAt: "2026-06-01T15:00:00.000Z",
      mediaAssetIds: ["media_1"],
      targets: [
        { platform: "tiktok", options: { privacy: "public" } },
        { platform: "instagram", options: { placement: "reel" } },
        { platform: "youtube", options: { title: "New launch", visibility: "public" } },
        { platform: "facebook", options: { postType: "reel" } }
      ]
    });

    expect(result.success).toBe(true);
  });

  it("rejects TikTok for carousel posts", () => {
    const result = createPostInputSchema.safeParse({
      contentFormat: "carousel",
      captionBase: "Gallery",
      scheduledAt: null,
      mediaAssetIds: ["media_1", "media_2"],
      targets: [{ platform: "tiktok", options: {} }]
    });

    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.message).toContain("does not support carousel");
  });

  it("requires at least two media assets for carousel", () => {
    const result = createPostInputSchema.safeParse({
      contentFormat: "carousel",
      captionBase: "Gallery",
      scheduledAt: null,
      mediaAssetIds: ["media_1"],
      targets: [{ platform: "instagram", options: { placement: "feed" } }]
    });

    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.message).toContain("at least two media assets");
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run:

```powershell
bun run test tests/domain/post-schema.test.ts
```

Expected: FAIL because `createPostInputSchema` does not exist.

- [ ] **Step 3: Implement schema**

Create `src/lib/domain/post-schema.ts`:

```ts
import { z } from "zod";
import {
  contentFormats,
  isFormatSupported,
  platformsForPhaseOne
} from "./content";

const targetSchema = z.object({
  platform: z.enum(platformsForPhaseOne),
  socialAccountId: z.string().min(1).optional(),
  options: z.record(z.string(), z.unknown()).default({})
});

export const createPostInputSchema = z
  .object({
    contentFormat: z.enum(contentFormats),
    captionBase: z.string().max(2200).default(""),
    scheduledAt: z.string().datetime().nullable(),
    mediaAssetIds: z.array(z.string().min(1)),
    targets: z.array(targetSchema).min(1)
  })
  .superRefine((value, ctx) => {
    for (const target of value.targets) {
      if (!isFormatSupported(target.platform, value.contentFormat)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["targets"],
          message: `${target.platform} does not support ${value.contentFormat}`
        });
      }
    }

    if (value.contentFormat === "carousel" && value.mediaAssetIds.length < 2) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["mediaAssetIds"],
        message: "carousel requires at least two media assets"
      });
    }

    if (
      ["short_video", "video", "single_image", "story"].includes(value.contentFormat) &&
      value.mediaAssetIds.length < 1
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["mediaAssetIds"],
        message: `${value.contentFormat} requires at least one media asset`
      });
    }
  });

export type CreatePostInput = z.infer<typeof createPostInputSchema>;
```

- [ ] **Step 4: Run tests**

Run:

```powershell
bun run test tests/domain/post-schema.test.ts tests/domain/content.test.ts
```

Expected: PASS.

- [ ] **Step 5: Commit**

```powershell
git add src/lib/domain/post-schema.ts tests/domain/post-schema.test.ts
git commit -m "feat: validate post creation input"
```

---

### Task 4: Add Database Schema and Row Types

**Files:**
- Create: `src/lib/db/schema.sql`
- Create: `src/lib/db/types.ts`

- [ ] **Step 1: Create SQL schema**

Create `src/lib/db/schema.sql`:

```sql
create extension if not exists "pgcrypto";

create table if not exists public.users (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  name text,
  created_at timestamptz not null default now()
);

create table if not exists public.social_accounts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  platform text not null check (platform in ('tiktok', 'instagram', 'youtube', 'facebook')),
  account_name text not null,
  account_external_id text not null,
  access_token_enc text not null,
  refresh_token_enc text,
  token_expires_at timestamptz,
  scopes text[] not null default '{}',
  created_at timestamptz not null default now(),
  unique (user_id, platform, account_external_id)
);

create table if not exists public.media_assets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  storage_key text not null,
  public_url text not null,
  type text not null check (type in ('video', 'image')),
  mime_type text not null,
  width integer,
  height integer,
  duration_s integer,
  size_bytes bigint not null,
  created_at timestamptz not null default now()
);

create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  content_format text not null check (content_format in ('short_video', 'video', 'single_image', 'carousel', 'story', 'text', 'link')),
  caption_base text not null default '',
  scheduled_at timestamptz,
  status text not null default 'queued' check (status in ('queued', 'scheduled', 'publishing', 'published', 'failed', 'cancelled')),
  created_at timestamptz not null default now()
);

create table if not exists public.post_media (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts(id) on delete cascade,
  media_asset_id uuid not null references public.media_assets(id) on delete cascade,
  sort_order integer not null default 0,
  role text not null default 'primary'
);

create table if not exists public.post_targets (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts(id) on delete cascade,
  platform text not null check (platform in ('tiktok', 'instagram', 'youtube', 'facebook')),
  social_account_id uuid references public.social_accounts(id) on delete set null,
  status text not null default 'queued' check (status in ('queued', 'scheduled', 'publishing', 'published', 'failed', 'cancelled')),
  platform_post_id text,
  error_message text,
  options_json jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_posts_user_created on public.posts(user_id, created_at desc);
create index if not exists idx_post_targets_post on public.post_targets(post_id);
create index if not exists idx_post_targets_status on public.post_targets(status);
```

- [ ] **Step 2: Create row types**

Create `src/lib/db/types.ts`:

```ts
import type { ContentFormat, Platform, TargetStatus } from "@/lib/domain/content";

export type UserRow = {
  id: string;
  email: string;
  name: string | null;
  created_at: string;
};

export type SocialAccountRow = {
  id: string;
  user_id: string;
  platform: Platform;
  account_name: string;
  account_external_id: string;
  access_token_enc: string;
  refresh_token_enc: string | null;
  token_expires_at: string | null;
  scopes: string[];
  created_at: string;
};

export type MediaAssetRow = {
  id: string;
  user_id: string;
  storage_key: string;
  public_url: string;
  type: "video" | "image";
  mime_type: string;
  width: number | null;
  height: number | null;
  duration_s: number | null;
  size_bytes: number;
  created_at: string;
};

export type PostRow = {
  id: string;
  user_id: string;
  content_format: ContentFormat;
  caption_base: string;
  scheduled_at: string | null;
  status: TargetStatus;
  created_at: string;
};

export type PostMediaRow = {
  id: string;
  post_id: string;
  media_asset_id: string;
  sort_order: number;
  role: string;
};

export type PostTargetRow = {
  id: string;
  post_id: string;
  platform: Platform;
  social_account_id: string | null;
  status: TargetStatus;
  platform_post_id: string | null;
  error_message: string | null;
  options_json: Record<string, unknown>;
  created_at: string;
  updated_at: string;
};
```

- [ ] **Step 3: Verify typecheck**

Run:

```powershell
bun run build
```

Expected: PASS.

- [ ] **Step 4: Commit**

```powershell
git add src/lib/db/schema.sql src/lib/db/types.ts
git commit -m "feat: add database schema"
```

---

### Task 5: Add Token Encryption

**Files:**
- Create: `src/lib/security/token-crypto.ts`
- Create: `tests/security/token-crypto.test.ts`

- [ ] **Step 1: Write failing encryption tests**

Create `tests/security/token-crypto.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { decryptToken, encryptToken } from "@/lib/security/token-crypto";

describe("token crypto", () => {
  const key = "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef";

  it("encrypts and decrypts a provider token", () => {
    const encrypted = encryptToken("provider-secret-token", key);
    expect(encrypted).not.toContain("provider-secret-token");
    expect(decryptToken(encrypted, key)).toBe("provider-secret-token");
  });

  it("rejects malformed encrypted payloads", () => {
    expect(() => decryptToken("not-valid", key)).toThrow("Invalid encrypted token");
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run:

```powershell
bun run test tests/security/token-crypto.test.ts
```

Expected: FAIL because `token-crypto.ts` does not exist.

- [ ] **Step 3: Implement token crypto**

Create `src/lib/security/token-crypto.ts`:

```ts
import { createCipheriv, createDecipheriv, randomBytes } from "crypto";

const ALGORITHM = "aes-256-gcm";
const IV_BYTES = 12;

function parseHexKey(hexKey: string): Buffer {
  const key = Buffer.from(hexKey, "hex");
  if (key.length !== 32) {
    throw new Error("TOKEN_ENCRYPTION_KEY must be a 32-byte hex string");
  }
  return key;
}

export function encryptToken(token: string, hexKey: string): string {
  const key = parseHexKey(hexKey);
  const iv = randomBytes(IV_BYTES);
  const cipher = createCipheriv(ALGORITHM, key, iv);
  const encrypted = Buffer.concat([cipher.update(token, "utf8"), cipher.final()]);
  const authTag = cipher.getAuthTag();

  return [iv, authTag, encrypted].map((part) => part.toString("base64url")).join(".");
}

export function decryptToken(payload: string, hexKey: string): string {
  const parts = payload.split(".");
  if (parts.length !== 3) {
    throw new Error("Invalid encrypted token");
  }

  try {
    const [ivRaw, authTagRaw, encryptedRaw] = parts;
    const key = parseHexKey(hexKey);
    const iv = Buffer.from(ivRaw, "base64url");
    const authTag = Buffer.from(authTagRaw, "base64url");
    const encrypted = Buffer.from(encryptedRaw, "base64url");
    const decipher = createDecipheriv(ALGORITHM, key, iv);
    decipher.setAuthTag(authTag);
    return Buffer.concat([decipher.update(encrypted), decipher.final()]).toString("utf8");
  } catch {
    throw new Error("Invalid encrypted token");
  }
}
```

- [ ] **Step 4: Run tests**

Run:

```powershell
bun run test tests/security/token-crypto.test.ts
```

Expected: PASS.

- [ ] **Step 5: Commit**

```powershell
git add src/lib/security/token-crypto.ts tests/security/token-crypto.test.ts
git commit -m "feat: encrypt provider tokens"
```

---

### Task 6: Add Connector Interface and Provider Validation

**Files:**
- Create: `src/lib/connectors/types.ts`
- Create: `src/lib/connectors/tiktok.ts`
- Create: `src/lib/connectors/instagram.ts`
- Create: `src/lib/connectors/youtube.ts`
- Create: `src/lib/connectors/facebook.ts`
- Create: `src/lib/connectors/index.ts`
- Create: `tests/connectors/tiktok.test.ts`
- Create: `tests/connectors/instagram.test.ts`
- Create: `tests/connectors/youtube.test.ts`
- Create: `tests/connectors/facebook.test.ts`

- [ ] **Step 1: Write TikTok connector test**

Create `tests/connectors/tiktok.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { tiktokConnector } from "@/lib/connectors/tiktok";

describe("tiktokConnector", () => {
  it("supports short video only", () => {
    expect(tiktokConnector.supports("short_video")).toBe(true);
    expect(tiktokConnector.supports("carousel")).toBe(false);
  });

  it("requires video media", () => {
    const result = tiktokConnector.validate({
      contentFormat: "short_video",
      media: [{ type: "image", mimeType: "image/jpeg", sizeBytes: 1000 }],
      options: {}
    });

    expect(result.ok).toBe(false);
    expect(result.errors).toContain("TikTok requires a video asset");
  });
});
```

- [ ] **Step 2: Write Instagram connector test**

Create `tests/connectors/instagram.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { instagramConnector } from "@/lib/connectors/instagram";

describe("instagramConnector", () => {
  it("supports reel, image, carousel, and conditional story formats", () => {
    expect(instagramConnector.supports("short_video")).toBe(true);
    expect(instagramConnector.supports("single_image")).toBe(true);
    expect(instagramConnector.supports("carousel")).toBe(true);
    expect(instagramConnector.supports("story")).toBe(true);
    expect(instagramConnector.supports("link")).toBe(false);
  });

  it("requires at least two assets for carousel", () => {
    const result = instagramConnector.validate({
      contentFormat: "carousel",
      media: [{ type: "image", mimeType: "image/jpeg", sizeBytes: 1000 }],
      options: { placement: "feed" }
    });

    expect(result.ok).toBe(false);
    expect(result.errors).toContain("Instagram carousel requires at least two media assets");
  });
});
```

- [ ] **Step 3: Write YouTube connector test**

Create `tests/connectors/youtube.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { youtubeConnector } from "@/lib/connectors/youtube";

describe("youtubeConnector", () => {
  it("supports video formats only", () => {
    expect(youtubeConnector.supports("short_video")).toBe(true);
    expect(youtubeConnector.supports("video")).toBe(true);
    expect(youtubeConnector.supports("single_image")).toBe(false);
  });

  it("requires a title for publishing", () => {
    const result = youtubeConnector.validate({
      contentFormat: "video",
      media: [{ type: "video", mimeType: "video/mp4", sizeBytes: 1000 }],
      options: { visibility: "public" }
    });

    expect(result.ok).toBe(false);
    expect(result.errors).toContain("YouTube requires a title");
  });
});
```

- [ ] **Step 4: Write Facebook connector test**

Create `tests/connectors/facebook.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { facebookConnector } from "@/lib/connectors/facebook";

describe("facebookConnector", () => {
  it("supports Phase 1 Facebook formats", () => {
    expect(facebookConnector.supports("text")).toBe(true);
    expect(facebookConnector.supports("link")).toBe(true);
    expect(facebookConnector.supports("single_image")).toBe(true);
    expect(facebookConnector.supports("carousel")).toBe(true);
    expect(facebookConnector.supports("video")).toBe(true);
  });

  it("requires a URL for link posts", () => {
    const result = facebookConnector.validate({
      contentFormat: "link",
      media: [],
      options: {}
    });

    expect(result.ok).toBe(false);
    expect(result.errors).toContain("Facebook link posts require url");
  });
});
```

- [ ] **Step 5: Run tests to verify they fail**

Run:

```powershell
bun run test tests/connectors
```

Expected: FAIL because connector files do not exist.

- [ ] **Step 6: Implement connector types**

Create `src/lib/connectors/types.ts`:

```ts
import type { ContentFormat, Platform } from "@/lib/domain/content";

export type ConnectorMedia = {
  type: "video" | "image";
  mimeType: string;
  sizeBytes: number;
  width?: number | null;
  height?: number | null;
  durationS?: number | null;
  publicUrl?: string;
};

export type ConnectorValidationInput = {
  contentFormat: ContentFormat;
  media: ConnectorMedia[];
  options: Record<string, unknown>;
};

export type ConnectorValidationResult =
  | { ok: true; errors: [] }
  | { ok: false; errors: string[] };

export type PublishInput = ConnectorValidationInput & {
  postId: string;
  targetId: string;
  captionBase: string;
};

export type PublishResult = {
  platformPostId: string;
};

export type PlatformConnector = {
  platform: Platform;
  supports(format: ContentFormat): boolean;
  validate(input: ConnectorValidationInput): ConnectorValidationResult;
  publish(input: PublishInput): Promise<PublishResult>;
};

export function validation(errors: string[]): ConnectorValidationResult {
  return errors.length === 0 ? { ok: true, errors: [] } : { ok: false, errors };
}
```

- [ ] **Step 7: Implement provider connectors**

Create `src/lib/connectors/tiktok.ts`:

```ts
import { validation, type PlatformConnector } from "./types";

export const tiktokConnector: PlatformConnector = {
  platform: "tiktok",
  supports: (format) => format === "short_video",
  validate(input) {
    const errors: string[] = [];
    if (!this.supports(input.contentFormat)) errors.push(`TikTok does not support ${input.contentFormat}`);
    if (!input.media.some((asset) => asset.type === "video")) errors.push("TikTok requires a video asset");
    return validation(errors);
  },
  async publish(input) {
    return { platformPostId: `mock_tiktok_${input.targetId}` };
  }
};
```

Create `src/lib/connectors/instagram.ts`:

```ts
import { validation, type PlatformConnector } from "./types";

const supported = ["short_video", "single_image", "carousel", "story"] as const;

export const instagramConnector: PlatformConnector = {
  platform: "instagram",
  supports: (format) => supported.includes(format as (typeof supported)[number]),
  validate(input) {
    const errors: string[] = [];
    if (!this.supports(input.contentFormat)) errors.push(`Instagram does not support ${input.contentFormat}`);
    if (input.contentFormat === "carousel" && input.media.length < 2) {
      errors.push("Instagram carousel requires at least two media assets");
    }
    if (input.contentFormat === "single_image" && !input.media.some((asset) => asset.type === "image")) {
      errors.push("Instagram single image requires an image asset");
    }
    if (input.contentFormat === "short_video" && !input.media.some((asset) => asset.type === "video")) {
      errors.push("Instagram Reels require a video asset");
    }
    return validation(errors);
  },
  async publish(input) {
    return { platformPostId: `mock_instagram_${input.targetId}` };
  }
};
```

Create `src/lib/connectors/youtube.ts`:

```ts
import { validation, type PlatformConnector } from "./types";

export const youtubeConnector: PlatformConnector = {
  platform: "youtube",
  supports: (format) => format === "short_video" || format === "video",
  validate(input) {
    const errors: string[] = [];
    if (!this.supports(input.contentFormat)) errors.push(`YouTube does not support ${input.contentFormat}`);
    if (!input.media.some((asset) => asset.type === "video")) errors.push("YouTube requires a video asset");
    if (typeof input.options.title !== "string" || input.options.title.trim().length === 0) {
      errors.push("YouTube requires a title");
    }
    return validation(errors);
  },
  async publish(input) {
    return { platformPostId: `mock_youtube_${input.targetId}` };
  }
};
```

Create `src/lib/connectors/facebook.ts`:

```ts
import { validation, type PlatformConnector } from "./types";

const supported = ["text", "link", "single_image", "carousel", "short_video", "video", "story"] as const;

export const facebookConnector: PlatformConnector = {
  platform: "facebook",
  supports: (format) => supported.includes(format as (typeof supported)[number]),
  validate(input) {
    const errors: string[] = [];
    if (!this.supports(input.contentFormat)) errors.push(`Facebook does not support ${input.contentFormat}`);
    if (input.contentFormat === "link" && typeof input.options.url !== "string") {
      errors.push("Facebook link posts require url");
    }
    if (input.contentFormat === "single_image" && !input.media.some((asset) => asset.type === "image")) {
      errors.push("Facebook image posts require an image asset");
    }
    if (input.contentFormat === "carousel" && input.media.length < 2) {
      errors.push("Facebook carousel requires at least two media assets");
    }
    return validation(errors);
  },
  async publish(input) {
    return { platformPostId: `mock_facebook_${input.targetId}` };
  }
};
```

Create `src/lib/connectors/index.ts`:

```ts
import type { Platform } from "@/lib/domain/content";
import type { PlatformConnector } from "./types";
import { facebookConnector } from "./facebook";
import { instagramConnector } from "./instagram";
import { tiktokConnector } from "./tiktok";
import { youtubeConnector } from "./youtube";

export const connectors: Record<Platform, PlatformConnector> = {
  tiktok: tiktokConnector,
  instagram: instagramConnector,
  youtube: youtubeConnector,
  facebook: facebookConnector
};
```

- [ ] **Step 8: Run tests**

Run:

```powershell
bun run test tests/connectors
```

Expected: PASS.

- [ ] **Step 9: Commit**

```powershell
git add src/lib/connectors tests/connectors
git commit -m "feat: add platform connector validation"
```

---

### Task 7: Add Post Creation Service

**Files:**
- Create: `src/lib/services/post-service.ts`
- Create: `tests/services/post-service.test.ts`

- [ ] **Step 1: Write failing service tests**

Create `tests/services/post-service.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { createPostDraft } from "@/lib/services/post-service";

describe("createPostDraft", () => {
  it("creates one post target per selected platform", () => {
    const draft = createPostDraft({
      userId: "user_1",
      input: {
        contentFormat: "short_video",
        captionBase: "Launch video",
        scheduledAt: "2026-06-01T15:00:00.000Z",
        mediaAssetIds: ["media_1"],
        targets: [
          { platform: "tiktok", options: {} },
          { platform: "instagram", options: { placement: "reel" } },
          { platform: "youtube", options: { title: "Launch video" } },
          { platform: "facebook", options: { postType: "reel" } }
        ]
      }
    });

    expect(draft.post.status).toBe("scheduled");
    expect(draft.postMedia).toHaveLength(1);
    expect(draft.targets.map((target) => target.platform)).toEqual([
      "tiktok",
      "instagram",
      "youtube",
      "facebook"
    ]);
  });

  it("marks immediate posts as queued", () => {
    const draft = createPostDraft({
      userId: "user_1",
      input: {
        contentFormat: "text",
        captionBase: "Hello Facebook",
        scheduledAt: null,
        mediaAssetIds: [],
        targets: [{ platform: "facebook", options: {} }]
      }
    });

    expect(draft.post.status).toBe("queued");
    expect(draft.targets[0].status).toBe("queued");
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run:

```powershell
bun run test tests/services/post-service.test.ts
```

Expected: FAIL because `post-service.ts` does not exist.

- [ ] **Step 3: Implement post creation service**

Create `src/lib/services/post-service.ts`:

```ts
import { createPostInputSchema, type CreatePostInput } from "@/lib/domain/post-schema";
import type { PostMediaRow, PostRow, PostTargetRow } from "@/lib/db/types";

type CreatePostDraftArgs = {
  userId: string;
  input: CreatePostInput;
};

type PostDraft = {
  post: PostRow;
  postMedia: PostMediaRow[];
  targets: PostTargetRow[];
};

function id(prefix: string, index = 0): string {
  return `${prefix}_${index}_${Date.now()}`;
}

export function createPostDraft(args: CreatePostDraftArgs): PostDraft {
  const input = createPostInputSchema.parse(args.input);
  const now = new Date().toISOString();
  const postId = id("post");
  const status = input.scheduledAt ? "scheduled" : "queued";

  return {
    post: {
      id: postId,
      user_id: args.userId,
      content_format: input.contentFormat,
      caption_base: input.captionBase,
      scheduled_at: input.scheduledAt,
      status,
      created_at: now
    },
    postMedia: input.mediaAssetIds.map((mediaAssetId, index) => ({
      id: id("post_media", index),
      post_id: postId,
      media_asset_id: mediaAssetId,
      sort_order: index,
      role: index === 0 ? "primary" : "secondary"
    })),
    targets: input.targets.map((target, index) => ({
      id: id("target", index),
      post_id: postId,
      platform: target.platform,
      social_account_id: target.socialAccountId ?? null,
      status,
      platform_post_id: null,
      error_message: null,
      options_json: target.options,
      created_at: now,
      updated_at: now
    }))
  };
}
```

- [ ] **Step 4: Run tests**

Run:

```powershell
bun run test tests/services/post-service.test.ts tests/domain/post-schema.test.ts
```

Expected: PASS.

- [ ] **Step 5: Commit**

```powershell
git add src/lib/services/post-service.ts tests/services/post-service.test.ts
git commit -m "feat: create post drafts"
```

---

### Task 8: Add Publish Fan-Out Service

**Files:**
- Create: `src/lib/services/publish-service.ts`
- Create: `src/lib/jobs/publish-post.ts`
- Create: `tests/services/publish-service.test.ts`

- [ ] **Step 1: Write failing fan-out tests**

Create `tests/services/publish-service.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { publishTargets } from "@/lib/services/publish-service";

describe("publishTargets", () => {
  it("publishes each target independently", async () => {
    const result = await publishTargets({
      post: {
        id: "post_1",
        user_id: "user_1",
        content_format: "short_video",
        caption_base: "Launch video",
        scheduled_at: null,
        status: "queued",
        created_at: "2026-05-31T00:00:00.000Z"
      },
      media: [{ type: "video", mimeType: "video/mp4", sizeBytes: 1000, publicUrl: "https://cdn.example/video.mp4" }],
      targets: [
        {
          id: "target_tiktok",
          post_id: "post_1",
          platform: "tiktok",
          social_account_id: null,
          status: "queued",
          platform_post_id: null,
          error_message: null,
          options_json: {},
          created_at: "2026-05-31T00:00:00.000Z",
          updated_at: "2026-05-31T00:00:00.000Z"
        },
        {
          id: "target_youtube",
          post_id: "post_1",
          platform: "youtube",
          social_account_id: null,
          status: "queued",
          platform_post_id: null,
          error_message: null,
          options_json: { title: "Launch video" },
          created_at: "2026-05-31T00:00:00.000Z",
          updated_at: "2026-05-31T00:00:00.000Z"
        }
      ]
    });

    expect(result.map((target) => target.status)).toEqual(["published", "published"]);
    expect(result[0].platform_post_id).toBe("mock_tiktok_target_tiktok");
    expect(result[1].platform_post_id).toBe("mock_youtube_target_youtube");
  });

  it("marks only the invalid target as failed", async () => {
    const result = await publishTargets({
      post: {
        id: "post_1",
        user_id: "user_1",
        content_format: "short_video",
        caption_base: "Launch video",
        scheduled_at: null,
        status: "queued",
        created_at: "2026-05-31T00:00:00.000Z"
      },
      media: [{ type: "image", mimeType: "image/jpeg", sizeBytes: 1000 }],
      targets: [
        {
          id: "target_tiktok",
          post_id: "post_1",
          platform: "tiktok",
          social_account_id: null,
          status: "queued",
          platform_post_id: null,
          error_message: null,
          options_json: {},
          created_at: "2026-05-31T00:00:00.000Z",
          updated_at: "2026-05-31T00:00:00.000Z"
        },
        {
          id: "target_facebook",
          post_id: "post_1",
          platform: "facebook",
          social_account_id: null,
          status: "queued",
          platform_post_id: null,
          error_message: null,
          options_json: {},
          created_at: "2026-05-31T00:00:00.000Z",
          updated_at: "2026-05-31T00:00:00.000Z"
        }
      ]
    });

    expect(result[0].status).toBe("failed");
    expect(result[0].error_message).toContain("TikTok requires a video asset");
    expect(result[1].status).toBe("published");
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run:

```powershell
bun run test tests/services/publish-service.test.ts
```

Expected: FAIL because `publish-service.ts` does not exist.

- [ ] **Step 3: Implement publish service**

Create `src/lib/services/publish-service.ts`:

```ts
import type { PostRow, PostTargetRow } from "@/lib/db/types";
import { connectors } from "@/lib/connectors";
import type { ConnectorMedia } from "@/lib/connectors/types";

type PublishTargetsArgs = {
  post: PostRow;
  media: ConnectorMedia[];
  targets: PostTargetRow[];
};

export async function publishTargets(args: PublishTargetsArgs): Promise<PostTargetRow[]> {
  return Promise.all(
    args.targets.map(async (target) => {
      const connector = connectors[target.platform];
      const validation = connector.validate({
        contentFormat: args.post.content_format,
        media: args.media,
        options: target.options_json
      });

      if (!validation.ok) {
        return {
          ...target,
          status: "failed",
          error_message: validation.errors.join("; "),
          updated_at: new Date().toISOString()
        };
      }

      try {
        const published = await connector.publish({
          postId: args.post.id,
          targetId: target.id,
          captionBase: args.post.caption_base,
          contentFormat: args.post.content_format,
          media: args.media,
          options: target.options_json
        });

        return {
          ...target,
          status: "published",
          platform_post_id: published.platformPostId,
          error_message: null,
          updated_at: new Date().toISOString()
        };
      } catch (error) {
        return {
          ...target,
          status: "failed",
          error_message: error instanceof Error ? error.message : "Unknown publish error",
          updated_at: new Date().toISOString()
        };
      }
    })
  );
}
```

Create `src/lib/jobs/publish-post.ts`:

```ts
import type { PostRow, PostTargetRow } from "@/lib/db/types";
import type { ConnectorMedia } from "@/lib/connectors/types";
import { publishTargets } from "@/lib/services/publish-service";

export type PublishPostJobInput = {
  post: PostRow;
  media: ConnectorMedia[];
  targets: PostTargetRow[];
};

export async function runPublishPostJob(input: PublishPostJobInput): Promise<PostTargetRow[]> {
  return publishTargets(input);
}
```

- [ ] **Step 4: Run tests**

Run:

```powershell
bun run test tests/services/publish-service.test.ts tests/connectors
```

Expected: PASS.

- [ ] **Step 5: Commit**

```powershell
git add src/lib/services/publish-service.ts src/lib/jobs/publish-post.ts tests/services/publish-service.test.ts
git commit -m "feat: publish targets independently"
```

---

### Task 9: Add API Route Contracts

**Files:**
- Create: `src/app/api/posts/route.ts`
- Create: `src/app/api/uploads/route.ts`
- Create: `src/app/api/jobs/publish/route.ts`
- Create: `tests/api/posts.test.ts`

- [ ] **Step 1: Write failing posts API test**

Create `tests/api/posts.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { POST } from "@/app/api/posts/route";

describe("POST /api/posts", () => {
  it("returns a post draft with platform targets", async () => {
    const request = new Request("http://localhost/api/posts", {
      method: "POST",
      body: JSON.stringify({
        userId: "user_1",
        contentFormat: "text",
        captionBase: "Hello Facebook",
        scheduledAt: null,
        mediaAssetIds: [],
        targets: [{ platform: "facebook", options: {} }]
      })
    });

    const response = await POST(request);
    const body = await response.json();

    expect(response.status).toBe(201);
    expect(body.post.content_format).toBe("text");
    expect(body.targets).toHaveLength(1);
  });

  it("returns 400 for incompatible platform targets", async () => {
    const request = new Request("http://localhost/api/posts", {
      method: "POST",
      body: JSON.stringify({
        userId: "user_1",
        contentFormat: "carousel",
        captionBase: "Gallery",
        scheduledAt: null,
        mediaAssetIds: ["media_1", "media_2"],
        targets: [{ platform: "youtube", options: {} }]
      })
    });

    const response = await POST(request);
    const body = await response.json();

    expect(response.status).toBe(400);
    expect(body.error).toContain("youtube does not support carousel");
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run:

```powershell
bun run test tests/api/posts.test.ts
```

Expected: FAIL because route files do not exist.

- [ ] **Step 3: Implement API routes**

Create `src/app/api/posts/route.ts`:

```ts
import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { createPostDraft } from "@/lib/services/post-service";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { userId, ...input } = body;

    if (typeof userId !== "string" || userId.length === 0) {
      return NextResponse.json({ error: "userId is required" }, { status: 400 });
    }

    const draft = createPostDraft({ userId, input });
    return NextResponse.json(draft, { status: 201 });
  } catch (error) {
    if (error instanceof ZodError) {
      return NextResponse.json({ error: error.issues[0]?.message ?? "Invalid post input" }, { status: 400 });
    }

    return NextResponse.json({ error: "Unable to create post" }, { status: 500 });
  }
}
```

Create `src/app/api/uploads/route.ts`:

```ts
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  const body = await request.json();
  if (typeof body.fileName !== "string" || typeof body.mimeType !== "string") {
    return NextResponse.json({ error: "fileName and mimeType are required" }, { status: 400 });
  }

  return NextResponse.json(
    {
      storageKey: `uploads/${Date.now()}-${body.fileName}`,
      uploadUrl: "/api/uploads/mock-upload",
      publicUrl: `https://cdn.example/${body.fileName}`
    },
    { status: 201 }
  );
}
```

Create `src/app/api/jobs/publish/route.ts`:

```ts
import { NextResponse } from "next/server";
import { runPublishPostJob } from "@/lib/jobs/publish-post";

export async function POST(request: Request) {
  const body = await request.json();
  const targets = await runPublishPostJob(body);
  return NextResponse.json({ targets }, { status: 200 });
}
```

- [ ] **Step 4: Run tests**

Run:

```powershell
bun run test tests/api/posts.test.ts
```

Expected: PASS.

- [ ] **Step 5: Commit**

```powershell
git add src/app/api tests/api/posts.test.ts
git commit -m "feat: add post api contracts"
```

---

### Task 10: Build MVP UI Shell and Composer

**Files:**
- Modify: `src/app/layout.tsx`
- Modify: `src/app/page.tsx`
- Create: `src/app/accounts/page.tsx`
- Create: `src/app/calendar/page.tsx`
- Create: `src/app/posts/[id]/page.tsx`
- Create: `src/components/app-shell.tsx`
- Create: `src/components/composer/composer.tsx`
- Create: `src/components/composer/platform-targets.tsx`
- Create: `src/components/composer/media-picker.tsx`
- Create: `src/components/status/status-badge.tsx`
- Create: `tests/ui/composer.test.tsx`

- [ ] **Step 1: Write failing composer test**

Create `tests/ui/composer.test.tsx`:

```tsx
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { Composer } from "@/components/composer/composer";

describe("Composer", () => {
  it("disables TikTok and YouTube for carousel posts", async () => {
    render(<Composer />);
    await userEvent.selectOptions(screen.getByLabelText("Format"), "carousel");

    expect(screen.getByLabelText("TikTok")).toBeDisabled();
    expect(screen.getByLabelText("YouTube")).toBeDisabled();
    expect(screen.getByLabelText("Instagram")).not.toBeDisabled();
    expect(screen.getByLabelText("Facebook")).not.toBeDisabled();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run:

```powershell
bun run test tests/ui/composer.test.tsx
```

Expected: FAIL because `Composer` does not exist.

- [ ] **Step 3: Implement app shell**

Create `src/components/app-shell.tsx`:

```tsx
import Link from "next/link";
import type { ReactNode } from "react";

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-zinc-50 text-zinc-950">
      <header className="border-b bg-white">
        <nav className="mx-auto flex max-w-6xl items-center gap-4 px-4 py-3">
          <Link className="font-semibold" href="/">PostSync</Link>
          <Link href="/calendar">Calendar</Link>
          <Link href="/accounts">Accounts</Link>
        </nav>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-6">{children}</main>
    </div>
  );
}
```

Modify `src/app/layout.tsx`:

```tsx
import type { Metadata } from "next";
import "./globals.css";
import { AppShell } from "@/components/app-shell";

export const metadata: Metadata = {
  title: "PostSync",
  description: "Schedule and publish social posts"
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
```

- [ ] **Step 4: Implement composer components**

Create `src/components/composer/platform-targets.tsx`:

```tsx
"use client";

import type { ContentFormat, Platform } from "@/lib/domain/content";
import { isFormatSupported, platformsForPhaseOne } from "@/lib/domain/content";

const labels: Record<Platform, string> = {
  tiktok: "TikTok",
  instagram: "Instagram",
  youtube: "YouTube",
  facebook: "Facebook"
};

export function PlatformTargets({ format }: { format: ContentFormat }) {
  return (
    <fieldset className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      <legend className="mb-2 text-sm font-medium">Platforms</legend>
      {platformsForPhaseOne.map((platform) => {
        const supported = isFormatSupported(platform, format);
        return (
          <label key={platform} className="flex items-center gap-2 rounded border bg-white p-3">
            <input
              aria-label={labels[platform]}
              type="checkbox"
              disabled={!supported}
              defaultChecked={supported}
            />
            <span>{labels[platform]}</span>
          </label>
        );
      })}
    </fieldset>
  );
}
```

Create `src/components/composer/media-picker.tsx`:

```tsx
export function MediaPicker() {
  return (
    <div className="rounded border bg-white p-4">
      <label className="block text-sm font-medium" htmlFor="media">
        Media
      </label>
      <input id="media" className="mt-2 block w-full text-sm" type="file" multiple />
    </div>
  );
}
```

Create `src/components/composer/composer.tsx`:

```tsx
"use client";

import { useState } from "react";
import type { ContentFormat } from "@/lib/domain/content";
import { contentFormats } from "@/lib/domain/content";
import { MediaPicker } from "./media-picker";
import { PlatformTargets } from "./platform-targets";

export function Composer() {
  const [format, setFormat] = useState<ContentFormat>("short_video");

  return (
    <section className="grid gap-5">
      <div>
        <h1 className="text-2xl font-semibold">Create post</h1>
        <p className="mt-1 text-sm text-zinc-600">Compose once, customize per platform, publish when ready.</p>
      </div>
      <div className="grid gap-4 rounded border bg-white p-4">
        <label className="grid gap-2 text-sm font-medium">
          Format
          <select
            className="rounded border px-3 py-2"
            value={format}
            onChange={(event) => setFormat(event.target.value as ContentFormat)}
          >
            {contentFormats.map((item) => (
              <option key={item} value={item}>{item.replace("_", " ")}</option>
            ))}
          </select>
        </label>
        <label className="grid gap-2 text-sm font-medium">
          Caption
          <textarea className="min-h-28 rounded border px-3 py-2" />
        </label>
        <MediaPicker />
        <PlatformTargets format={format} />
      </div>
    </section>
  );
}
```

- [ ] **Step 5: Implement pages**

Modify `src/app/page.tsx`:

```tsx
import { Composer } from "@/components/composer/composer";

export default function Home() {
  return <Composer />;
}
```

Create `src/app/accounts/page.tsx`:

```tsx
import { platformsForPhaseOne } from "@/lib/domain/content";

export default function AccountsPage() {
  return (
    <section>
      <h1 className="text-2xl font-semibold">Accounts</h1>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        {platformsForPhaseOne.map((platform) => (
          <div key={platform} className="rounded border bg-white p-4">
            <h2 className="font-medium capitalize">{platform}</h2>
            <p className="mt-1 text-sm text-zinc-600">Not connected</p>
            <button className="mt-3 rounded bg-zinc-950 px-3 py-2 text-sm text-white">Connect</button>
          </div>
        ))}
      </div>
    </section>
  );
}
```

Create `src/app/calendar/page.tsx`:

```tsx
export default function CalendarPage() {
  return (
    <section>
      <h1 className="text-2xl font-semibold">Calendar</h1>
      <div className="mt-4 rounded border bg-white p-6 text-sm text-zinc-600">
        Scheduled posts will appear here.
      </div>
    </section>
  );
}
```

Create `src/app/posts/[id]/page.tsx`:

```tsx
export default async function PostDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <section>
      <h1 className="text-2xl font-semibold">Post {id}</h1>
      <div className="mt-4 rounded border bg-white p-6 text-sm text-zinc-600">
        Platform status details will appear here.
      </div>
    </section>
  );
}
```

Create `src/components/status/status-badge.tsx`:

```tsx
import type { TargetStatus } from "@/lib/domain/content";

export function StatusBadge({ status }: { status: TargetStatus }) {
  return <span className="rounded bg-zinc-100 px-2 py-1 text-xs font-medium">{status}</span>;
}
```

- [ ] **Step 6: Run tests and build**

Run:

```powershell
bun run test tests/ui/composer.test.tsx
bun run build
```

Expected: PASS.

- [ ] **Step 7: Commit**

```powershell
git add src/app src/components tests/ui/composer.test.tsx
git commit -m "feat: add publishing workspace ui"
```

---

### Task 11: Add OAuth Route Skeletons

**Files:**
- Create: `src/app/api/oauth/[platform]/start/route.ts`
- Create: `src/app/api/oauth/[platform]/callback/route.ts`
- Create: `src/lib/services/oauth-service.ts`
- Create: `tests/services/oauth-service.test.ts`

- [ ] **Step 1: Write failing OAuth service tests**

Create `tests/services/oauth-service.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { buildOAuthStartUrl } from "@/lib/services/oauth-service";

describe("buildOAuthStartUrl", () => {
  it("builds TikTok OAuth URL", () => {
    const url = buildOAuthStartUrl({
      platform: "tiktok",
      clientId: "client_tiktok",
      redirectUri: "https://app.example/api/oauth/tiktok/callback",
      state: "state_123"
    });

    expect(url).toContain("client_key=client_tiktok");
    expect(url).toContain("state=state_123");
  });

  it("builds YouTube OAuth URL with upload scope", () => {
    const url = buildOAuthStartUrl({
      platform: "youtube",
      clientId: "client_google",
      redirectUri: "https://app.example/api/oauth/youtube/callback",
      state: "state_123"
    });

    expect(url).toContain("scope=https%3A%2F%2Fwww.googleapis.com%2Fauth%2Fyoutube.upload");
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run:

```powershell
bun run test tests/services/oauth-service.test.ts
```

Expected: FAIL because `oauth-service.ts` does not exist.

- [ ] **Step 3: Implement OAuth service**

Create `src/lib/services/oauth-service.ts`:

```ts
import type { Platform } from "@/lib/domain/content";

type OAuthStartArgs = {
  platform: Platform;
  clientId: string;
  redirectUri: string;
  state: string;
};

const oauthConfig: Record<Platform, { baseUrl: string; clientParam: string; scopes: string[] }> = {
  tiktok: {
    baseUrl: "https://www.tiktok.com/v2/auth/authorize/",
    clientParam: "client_key",
    scopes: ["video.publish", "video.upload", "user.info.basic"]
  },
  instagram: {
    baseUrl: "https://www.facebook.com/v20.0/dialog/oauth",
    clientParam: "client_id",
    scopes: ["instagram_basic", "instagram_content_publish", "pages_show_list", "pages_read_engagement"]
  },
  facebook: {
    baseUrl: "https://www.facebook.com/v20.0/dialog/oauth",
    clientParam: "client_id",
    scopes: ["pages_show_list", "pages_read_engagement", "pages_manage_posts"]
  },
  youtube: {
    baseUrl: "https://accounts.google.com/o/oauth2/v2/auth",
    clientParam: "client_id",
    scopes: ["https://www.googleapis.com/auth/youtube.upload"]
  }
};

export function buildOAuthStartUrl(args: OAuthStartArgs): string {
  const config = oauthConfig[args.platform];
  const url = new URL(config.baseUrl);
  url.searchParams.set(config.clientParam, args.clientId);
  url.searchParams.set("redirect_uri", args.redirectUri);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("scope", config.scopes.join(" "));
  url.searchParams.set("state", args.state);
  return url.toString();
}
```

- [ ] **Step 4: Implement OAuth routes**

Create `src/app/api/oauth/[platform]/start/route.ts`:

```ts
import { NextResponse } from "next/server";
import { buildOAuthStartUrl } from "@/lib/services/oauth-service";
import type { Platform } from "@/lib/domain/content";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ platform: Platform }> }
) {
  const { platform } = await params;
  const requestUrl = new URL(request.url);
  const clientId = process.env[`${platform.toUpperCase()}_CLIENT_ID`] ?? "missing-client-id";
  const redirectUri = `${requestUrl.origin}/api/oauth/${platform}/callback`;
  const state = crypto.randomUUID();
  const url = buildOAuthStartUrl({ platform, clientId, redirectUri, state });

  return NextResponse.redirect(url);
}
```

Create `src/app/api/oauth/[platform]/callback/route.ts`:

```ts
import { NextResponse } from "next/server";
import type { Platform } from "@/lib/domain/content";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ platform: Platform }> }
) {
  const { platform } = await params;
  const url = new URL(request.url);
  const code = url.searchParams.get("code");

  if (!code) {
    return NextResponse.json({ error: "OAuth code is required" }, { status: 400 });
  }

  return NextResponse.json({
    platform,
    status: "received_code",
    codePreview: `${code.slice(0, 4)}...`
  });
}
```

- [ ] **Step 5: Run tests and build**

Run:

```powershell
bun run test tests/services/oauth-service.test.ts
bun run build
```

Expected: PASS.

- [ ] **Step 6: Commit**

```powershell
git add src/app/api/oauth src/lib/services/oauth-service.ts tests/services/oauth-service.test.ts
git commit -m "feat: add oauth route skeletons"
```

---

### Task 12: Final Verification

**Files:**
- Modify only files required by failing verification.

- [ ] **Step 1: Run full test suite**

Run:

```powershell
bun run test
```

Expected: PASS.

- [ ] **Step 2: Run production build**

Run:

```powershell
bun run build
```

Expected: PASS.

- [ ] **Step 3: Review worktree scope**

Run:

```powershell
git status --short
```

Expected: Only intentional files are modified or untracked.

- [ ] **Step 4: Commit final fixes if needed**

If verification required code fixes inside this project, commit the known implementation paths:

```powershell
git add package.json bun.lock next.config.ts tsconfig.json postcss.config.mjs tailwind.config.ts vitest.config.ts vitest.setup.ts src tests
git commit -m "fix: stabilize postsync mvp foundation"
```

Expected: No uncommitted implementation changes remain except user-created files outside `Programador de Posts`.

---

## Self-Review

- Spec coverage: The plan covers scaffold, domain compatibility, schema, token encryption, connectors, post creation, asynchronous fan-out, API contracts, OAuth skeletons, and the first-screen publishing workspace.
- Deferred by design: Live provider API calls, Supabase client persistence, Trigger.dev/Inngest deployment wiring, and production app review submissions are not completed in this first foundation plan. The connector and job boundaries are created so those can be implemented as follow-up plans without rewriting the product flow.
- Type consistency: `Platform`, `ContentFormat`, `TargetStatus`, `PostRow`, `PostTargetRow`, `ConnectorMedia`, and `CreatePostInput` are introduced before later tasks consume them.
