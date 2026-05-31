# PostSync MVP Design

Date: 2026-05-31

## Goal

PostSync is a managed publishing studio for scheduling and publishing social posts across multiple platforms from one workspace. The first MVP focuses on short-form video distribution while supporting the main Meta feed formats from the start.

The Phase 1 platforms are:

- TikTok
- Instagram
- YouTube
- Facebook

TikTok is mandatory in Phase 1. Instagram and Facebook must support more than Reels/video: single image, carousel/multiple images, and the main Page/feed formats available through the approved APIs. Stories are included only where the API, account type, and app review status allow them.

## Product Scope

The user creates a base post, uploads media, selects one or more platforms, customizes platform-specific fields, then publishes now or schedules for later. The system tracks publishing status per platform independently.

Phase 1 should support these content formats:

- `short_video`: TikTok video, Instagram Reel, YouTube Short, Facebook Reel/video.
- `video`: longer YouTube/Facebook video where needed.
- `single_image`: Instagram feed image and Facebook image post.
- `carousel`: Instagram carousel and Facebook multi-image/album-style post.
- `story`: Instagram/Facebook Story where API access, account type, and app review status allow it.
- `text`: Facebook text post.
- `link`: Facebook link post.

If a selected format is not supported on a platform, the UI should clearly disable that target or ask the user to provide an alternate asset/version. For example, a carousel cannot be sent directly to TikTok or YouTube as a native carousel.

## Recommended MVP Approach

Build a connector-based publishing core instead of hard-coding platform behavior into one flow.

Each platform connector owns:

- OAuth connection and token refresh.
- Validation rules for allowed formats, file types, dimensions, duration, and required fields.
- Publishing flow for each supported format.
- Polling, retries, and error mapping.
- Status updates back to the shared database.

This keeps the MVP focused while making later connectors for LinkedIn, Pinterest, X, and Reddit straightforward to add.

## Architecture

Use a managed/serverless stack:

- Next.js App Router for the web app and API routes.
- Supabase Postgres for persistent data.
- Supabase Auth or Clerk for authentication.
- Cloudflare R2 or Supabase Storage for media files.
- Trigger.dev v3 or Inngest for scheduled jobs, retries, and fan-out.
- Sentry and provider logs for observability.

Publishing is asynchronous. "Simultaneous" means the scheduler creates one independent job per selected platform target. If Instagram fails, TikTok, YouTube, and Facebook continue.

## Data Model

Core tables:

```text
users
  id
  email
  name
  created_at

social_accounts
  id
  user_id
  platform
  account_name
  account_external_id
  access_token_enc
  refresh_token_enc
  token_expires_at
  scopes
  created_at

media_assets
  id
  user_id
  storage_key
  public_url
  type
  mime_type
  width
  height
  duration_s
  size_bytes
  created_at

posts
  id
  user_id
  content_format
  caption_base
  scheduled_at
  status
  created_at

post_media
  id
  post_id
  media_asset_id
  sort_order
  role

post_targets
  id
  post_id
  platform
  social_account_id
  status
  platform_post_id
  error_message
  options_json
  created_at
  updated_at
```

`post_media` supports carousels and multi-asset posts. `post_targets.options_json` stores platform-specific fields such as YouTube title, Instagram placement, TikTok privacy options, and Facebook post type.

## Platform Requirements

### TikTok

TikTok is required in Phase 1 and focuses on video publishing.

Supported MVP format:

- `short_video`

Connector responsibilities:

- OAuth for TikTok accounts.
- Store and refresh tokens securely.
- Validate duration, file type, and required creator display requirements.
- Start the publish/upload flow.
- Poll publish status.
- Update the target as `published` or `failed`.

TikTok production posting may require app review. The app should still support sandbox/testing mode and make review blockers visible in admin/developer notes.

### Instagram

Instagram must support multiple content formats in Phase 1.

Supported MVP formats:

- `short_video` as Reels.
- `single_image` as feed image.
- `carousel` as feed carousel.
- `story` where the approved API, account type, and app review status support it.

Connector responsibilities:

- OAuth through Meta.
- Validate account requirements: Business or Creator Instagram account linked to a Facebook Page.
- Create media containers.
- Poll container processing where required.
- Publish containers.
- Track per-target status.

### YouTube

YouTube focuses on video publishing.

Supported MVP formats:

- `short_video` as Shorts-compatible upload.
- `video` as standard upload.

Connector responsibilities:

- Google OAuth with upload scope.
- Resumable video upload.
- Set title, description, visibility, and basic metadata.
- Track upload and processing status.

### Facebook

Facebook must support multiple Page publishing formats in Phase 1.

Supported MVP formats:

- `text`
- `link`
- `single_image`
- `carousel` or multiple-image/album-style post depending on Graph API support.
- `short_video` or `video`
- `story` where API access, account type, and app review status allow it.

Connector responsibilities:

- OAuth through Meta.
- Publish only to Facebook Pages in MVP, not personal profiles.
- Validate Page permissions and selected destination.
- Publish text, link, image, multi-image, and video flows.
- Track per-target status.

## User Experience

The first screen after login should be the publishing workspace, not a marketing landing page.

Primary views:

- Composer: create the base post, upload media, choose format, select platforms, customize per-platform fields.
- Calendar/Queue: see scheduled posts and platform statuses.
- Accounts: connect/disconnect TikTok, Instagram, YouTube, and Facebook.
- Post detail: inspect target-level status, errors, retry actions, and platform URLs.

The composer should guide compatibility:

- Selecting `short_video` enables TikTok, Instagram, YouTube, and Facebook.
- Selecting `carousel` enables Instagram and Facebook only.
- Selecting `single_image` enables Instagram and Facebook.
- Selecting `text` or `link` enables Facebook only in Phase 1.

## Error Handling

Every `post_target` has its own lifecycle:

- `queued`
- `scheduled`
- `publishing`
- `published`
- `failed`
- `cancelled`

Workers should retry transient errors with backoff. Permanent errors should save a clear `error_message`, such as missing permissions, unsupported file dimensions, expired token, app review limitation, media processing failure, or rate limit.

## Security

- Encrypt social access and refresh tokens at rest.
- Never expose provider tokens to the browser.
- Use signed upload URLs for media ingestion.
- Keep provider client secrets in server-only environment variables.
- Validate media type and size server-side before scheduling.
- Scope OAuth permissions to the minimum required for Phase 1.

## Testing Strategy

Phase 1 tests should cover:

- Content format compatibility rules.
- Connector validation for each platform.
- Post and target creation.
- Job fan-out behavior.
- Worker success/failure status transitions.
- OAuth callback handling with mocked providers.
- Media upload metadata persistence.

External API calls should be wrapped behind connector interfaces so unit tests can mock provider responses.

## Phase 1 Definition of Done

- User can sign in.
- User can connect TikTok, Instagram, YouTube, and Facebook accounts in dev/sandbox mode where production approval is pending.
- User can upload video and image assets.
- User can create and schedule a short-form video post to TikTok, Instagram, YouTube, and Facebook.
- User can create Instagram/Facebook single-image posts.
- User can create Instagram/Facebook carousel or multi-image posts.
- User can create Facebook video, text, and link posts.
- Story publishing is supported if the approved provider API access allows it; otherwise the UI must mark Stories as unavailable with a clear reason.
- Publishing jobs fan out per platform target.
- Each platform target has independent status and error details.
- Calendar/queue shows scheduled and completed posts.
- Tokens are encrypted at rest.

## Future Platforms

The connector architecture should leave room for:

- LinkedIn
- Pinterest
- X
- Reddit

These are intentionally out of Phase 1 implementation, but the data model and connector boundaries should not block adding them later.
