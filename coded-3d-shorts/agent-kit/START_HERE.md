# START HERE: brief for the browser agent

You will set up and then run the social accounts of three small educational channels. They belong to one person,
**the owner**, who handed you this folder. The owner is watching and steps in when you ask. Read this whole file
before you open a browser.

| Channel | Subject | Brand handle |
| --- | --- | --- |
| **Load Bearing** | engineering: how giant structures stay standing | `loadbearing3d` |
| **Wild Inside** | animals: X-raying nature's toughest survivors | `wildinside3d` |
| **Before Engines** | history: impossible builds without machines | `beforeengines` |

Each channel posts one vertical 3D-animated short (about 110 seconds, 1080×1920, English) a day to **YouTube
Shorts, TikTok, Instagram Reels and X**. That makes 3 channels × 4 platforms = **12 accounts**.

Your jobs, in this order:

- **A. Accounts:** get the 12 accounts created. The owner does the sign-up steps that need a person.
- **B. Profiles:** set the name, handle, picture, banner, bio and settings on each one.
- **C. Cross-links:** link each channel's accounts to one another.
- **D. First posts:** post each channel's first film to its 4 accounts.
- **E. Daily:** post each new film the owner hands you.

Every text you need is final and ready to paste. Do not rewrite any of it.

## 1. What is in this folder

| Path | What it is |
| --- | --- |
| `START_HERE.md` | this brief |
| `channels.json` | **the values to use**: names, handles in order of preference, bios, descriptions, settings, asset paths, and the first post of each channel with every text |
| `assets/<channel>/logo.png` | profile picture, 800×800, for all four platforms |
| `assets/<channel>/banner-youtube.png` | YouTube banner, 2560×1440 |
| `assets/<channel>/header-x.png` | X header, 1500×500 |
| `assets/<channel>/logo.svg` | the logo as a vector (not needed for uploads) |
| `assets/board.png` | what the three profiles should look like: check your work against it |
| `first-posts/<channel>/<film>/` | `video.mp4`, `cover.jpg`, `post.json` (exact texts) and `post.md` (the same texts in human form) |
| `REPORT_TEMPLATE.md` | copy it to `REPORT.md` and keep it up to date (section 9) |
| `OWNER_CHECKLIST.md` | the owner's own instructions (Indonesian). You don't need to read it. |
| `BRAND.md` | background on the brands. Read it only if something here is unclear. |

`<channel>` is the slug: `load-bearing`, `wild-inside` or `before-engines`. The videos come in a second zip,
`agent-kit-videos.zip`. Unzip it into the same place so each `video.mp4` lands next to its `cover.jpg`. If a
`video.mp4` is missing, ask the owner for it.

## 2. Ground rules (they override everything else in this brief)

1. **The owner does the person-only steps.** These are:
   - typing passwords and signing in;
   - one-time codes (SMS, email, authenticator) and two-factor setup;
   - CAPTCHAs and "are you human" checks;
   - birthdays and other personal details;
   - phone verification;
   - accepting terms of service;
   - anything involving payment or identity documents.

   When you reach one, stop, write `OWNER: <exactly what to do, on which page>` and wait. Never attempt, guess or
   work around these steps. Platforms ban accounts whose sign-ups or checks are automated, and a banned account
   loses every post.
2. **Never write a secret down.** Passwords, codes, recovery codes and cookies never go into `REPORT.md`, a file or
   a message.
3. **Touch only these 12 accounts.** If the browser is signed in to anything else, leave it alone.
4. **Check the active account before every change and every post.** The avatar and @handle on screen must belong
   to the channel you are working on. Posting a film to the wrong channel is the worst mistake you can make here.
   - If your browser supports separate profiles, use one profile per channel.
   - Otherwise use each platform's own account switcher.
5. **Do only what this brief lists.** Never do any of the following:
   - follow, like, comment on, reply to or message anyone else;
   - buy anything;
   - turn on ads, boosts, monetisation, subscriptions or paid verification;
   - change an email, phone, password, two-factor setting or recovery option;
   - delete anything. If something went up wrong, tell the owner instead.
6. **Move at a person's pace.**
   - Work on one platform at a time and let each upload finish.
   - Try a failing step at most twice, then stop and report it.
   - Leave at least 10 minutes between two posts on the same platform.
7. **Stop at once and report if you see any of these:**
   - "suspicious" or "unusual activity", or "try again later";
   - a temporary block or restriction, or a rate limit;
   - a request to confirm identity;
   - a copyright claim;
   - a community-guidelines warning or strike.

   Do not try a workaround: no other network, no VPN, no fresh browser, no other account.
8. **Post exactly what you are given.** If a text box rejects the length, shorten it by removing hashtags from the
   end, and log the change. Change nothing else. If text you type picks up a suggestion (a hashtag or mention
   pop-up), dismiss it so the text stays exact. Pasting avoids this.
9. **Give the same disclosure answers everywhere.** The animation is computer-made and the narration is a synthetic
   text-to-speech voice. No real person or real event is made to look real, and there is no sponsor.
   - Made for kids / audience: **No, not made for kids.**
   - YouTube "Altered or synthetic content": **No.** YouTube asks only about realistic content that could be
     mistaken for real, and these films are clearly animation.
   - TikTok "AI-generated content": **On.**
   - Instagram "AI label" / "AI info": **On**, if it is offered.
   - Branded content, paid partnership, "Disclose post content": **Off.**
10. **If a screen does not match this brief** (platforms move their menus), look for the setting with the same
    meaning. If you cannot find it within about two minutes, log `NOT FOUND: <setting>` and move on. Do not wander
    through unrelated settings.
11. **`REPORT.md` is your memory.** Update it after every step. If your session restarts, read it first and carry
    on from where it says you stopped.

## 3. Phase A: accounts

First ask the owner to confirm the plan they chose in their checklist:

- which Google account and which email go with which channel;
- whether all three YouTube channels sit under one Google account or under one each.

Write the answer, **without any passwords**, at the top of `REPORT.md`.

Work channel by channel, and within a channel go YouTube → TikTok → Instagram → X. For each account the owner
signs up or signs in, and you fill in the parts listed below.

Handles: each platform has a list in `channels.json`:

- `youtube.handles_in_order`;
- `tiktok.usernames_in_order`;
- `instagram.usernames_in_order`;
- `x.handles_in_order`.

Use the first one the platform shows as available. Keep the brand handle wherever it is free, even if another
platform needed a fallback. Log every handle you claim.

**YouTube** (a desktop browser; channels cannot be created in the mobile apps):

1. The owner signs in to the channel's Google account on youtube.com.
2. If that Google account has no channel yet:
   1. Open the avatar menu → **Create a channel**.
   2. Name = `youtube.channel_name`.
   3. Handle = the first free one in the list.
   4. Picture = `assets/<channel>/logo.png`.
   5. Create.
3. If the account already has a channel (one Google account holding all three):
   1. Go to youtube.com/account → **Add or manage your channel(s)** → **Create a channel**. This makes a Brand
      Account.
   2. Enter the same name, handle and picture.
4. Ask the owner to verify the channel by phone at youtube.com/verify (`OWNER:`). Custom thumbnails need it.
   **One phone number can verify only two channels a year**, so the third channel needs another number. If none is
   available, carry on: posts work without verification, and only the custom thumbnail waits.

**TikTok** (tiktok.com/signup):

- The owner signs up with the channel's email, enters their own birthday and completes the checks.
- TikTok gives the account a random username. You change it in Phase B.

**Instagram** (instagram.com/accounts/emailsignup):

- The owner signs up with the channel's email and enters their own birthday.
- Full name = `instagram.name`.
- Username = the first free one in the list.

**X** (x.com/i/flow/signup):

- The owner signs up with the channel's email or phone, enters their own birthday and completes the checks.
- Name = `x.name`.
- If the flow asks for a username, use the first free one in the list. Otherwise you set it in Phase B.

After each account, log it in `REPORT.md`: platform, handle, profile URL, status.

## 4. Phase B: profiles

Take the values from the channel's entry in `channels.json`. After each platform, compare the profile with
`assets/board.png`. The logo should sit centred in its circle. On the YouTube banner and X header, no text should
be cut off.

### YouTube (studio.youtube.com, with the right channel selected)

1. **Customization → Profile:**
   - Banner image → Upload → `banner-youtube.png`. Keep the suggested crop: the art is made for it.
   - Picture → Upload → `logo.png`.
   - Name and handle: check that they match.
   - Description = `youtube.description`.
   - Links: leave them for Phase C.
   - Contact email: leave empty.
   - Video watermark: skip it (it does not show on Shorts).
   - **Publish.**
2. **Settings → Channel → Basic info:**
   - Keywords = `youtube.keywords`.
   - Country of residence: ask the owner (`OWNER:`).
3. **Settings → Channel → Advanced settings:** Audience → **No, set this channel as not made for kids**.
4. **Settings → Upload defaults:**
   - Visibility = Public.
   - Category = `youtube.category`.
   - Video language and Title and description language = English.
   - Leave the comment defaults as they are.
   - **Save.**

### TikTok (tiktok.com, signed in as the channel)

1. **Profile → Edit profile:**
   - Photo = `logo.png`, centred.
   - Username = the first free one in the list. TikTok lets you change it only once every 30 days, so read it
     twice before saving.
   - Name = `tiktok.name`.
   - Bio = `tiktok.bio`.
   - Save.
2. Settings → Privacy: **Private account = Off.**
3. Keep it a personal account. Do not switch it to a Business account.

### Instagram (instagram.com)

1. **Edit profile:**
   - Photo = `logo.png`.
   - Bio = `instagram.bio`, keeping its three lines.
   - Website: leave it for Phase C.
   - Gender: "Prefer not to say".
   - Submit.
2. Name and username are in **Settings → Accounts Center → Profiles → (account)**:
   - Name = `instagram.name`.
   - Username = the first free one in the list (if it is not already set).
3. **Professional account:**
   1. Open Settings → **Account type and tools** → **Switch to professional account**.
   2. Choose **Creator**.
   3. Category = **Education**. If it is not listed, use "Digital creator".
   4. If the web version does not offer the switch, log `OWNER TODO: switch to Creator in the Instagram app`.
4. Make sure the account is public.

### X (x.com)

1. **Profile → Edit profile:**
   - Header = `header-x.png` → Apply, keeping the position.
   - Photo = `logo.png` → Apply.
   - Name = `x.name`.
   - Bio = `x.bio`.
   - Location: leave empty.
   - Website: leave it for Phase C.
   - Save.
2. **Settings → Your account → Account information → Username** = the first free one in the list. X may ask for
   the password: that is `OWNER:`.
3. **Settings → Privacy and safety → Audience and tagging → Protect your posts = Off.**
4. **Settings → Privacy and safety → Your posts:** "Mark media you post as having material that may be sensitive"
   = **Off**.

## 5. Phase C: cross-links (once a channel's four accounts exist)

Use the handles you actually claimed, as logged in `REPORT.md`.

- **YouTube** → Customization → Profile → Links → add three links, then Publish:
  - `TikTok` → `https://www.tiktok.com/@<tiktok handle>`
  - `Instagram` → `https://www.instagram.com/<instagram handle>/`
  - `X` → `https://x.com/<x handle>`
- **Instagram** → Edit profile → Website (or Links) → `https://www.youtube.com/@<youtube handle>`.
- **X** → Edit profile → Website → `https://www.youtube.com/@<youtube handle>`.
- **TikTok:** a link in the bio needs 1,000 followers or a Business account. Skip it and log `TikTok link: later`.

## 6. Phase D: first posts

The files are in `first-posts/<channel>/<film>/`:

- `video.mp4`;
- `cover.jpg`;
- `post.json`, which holds every text under the keys named below.

Post the channels in the order Load Bearing, Wild Inside, Before Engines, each at its `post_slot_wib` (Western
Indonesia Time, UTC+7). If the owner says to post now, do so, but keep 10 minutes between two posts on the same
platform. For each channel, go YouTube → TikTok → Instagram → X.

### YouTube Shorts (desktop YouTube Studio)

1. **Create → Upload videos** → `video.mp4`. YouTube treats a vertical video under 3 minutes as a Short.
2. **Details:**
   - Title = `youtube.title`.
   - Description = `youtube.description`. Paste it whole: it holds the sources and the hashtags.
   - Thumbnail: if **Upload file** is offered, use `cover.jpg`. If it is greyed out or missing, the channel is not
     phone-verified yet: skip it and log a TODO.
   - Audience = **No, it's not made for kids**.
3. **Show more:**
   - Altered content = **No**.
   - Tags = the words of the description's hashtags, without `#` and without "shorts".
   - Check that the category and language match the Upload defaults.
4. Skip Video elements. On **Checks**, wait for the result. If anything other than "No issues found" appears,
   stop and report it.
5. Visibility = **Public** → **Publish**. Copy the Short's link into `REPORT.md`.
6. **Thumbnail later**, if it was skipped and the channel is now verified:
   1. Go to Content → **Shorts** tab.
   2. Click the pencil → Thumbnail → upload `cover.jpg` → Save.
   3. If you see "Daily custom thumbnail limit reached", try the next day.
7. **Pinned comment:**
   1. Open the Short on youtube.com, as the channel.
   2. Comment `pinned_comment`.
   3. ⋮ → **Pin**.

### TikTok (tiktok.com/tiktokstudio/upload, or tiktok.com/upload)

1. Select `video.mp4` and wait for the upload to finish.
2. Description = `tiktok.caption`.
3. Cover:
   1. Click **Edit cover** → **Upload cover** → `cover.jpg` → Confirm.
   2. If there is no upload option, pick the frame at `cover.frame_seconds`.
4. Settings:
   - Who can watch = **Everyone**.
   - Comments, Duet and Stitch = on.
   - "Disclose post content" (branded content) = **Off**.
   - Under "Show more" / advanced settings: **AI-generated content = On**.
   - If a copyright check is offered, run it.
5. **Post.** Copy the video's link from the profile into `REPORT.md`.
6. **Pinned comment:** post `pinned_comment` as a comment, then ⋯ → **Pin**. If the web version has no Pin, log
   `OWNER TODO: pin the comment in the TikTok app`.

### Instagram Reels (instagram.com)

1. **Create (+) → Post → Select from computer** → `video.mp4`. Instagram shares videos as Reels.
2. Crop: choose **Original** so the video stays 9:16. Next.
3. Cover:
   1. Under **Cover photo**, choose **Select from computer** → `cover.jpg`.
   2. If there is only a slider, set it to `cover.frame_seconds`.
   3. Next.
4. Caption = `instagram.caption`, keeping its line breaks.
5. Leave location and collaborators empty.
6. Advanced settings:
   - **AI label = On**, if present.
   - Hide like counts = Off.
   - Turn off commenting = Off.
   - Share to Facebook = Off.
7. **Share.** Wait for "Your reel has been shared", then copy its link into `REPORT.md`.
8. **Pinned comment:** post `pinned_comment` as a comment, then ⋯ → **Pin**. If the web version has no Pin, log an
   owner TODO.
9. On the profile grid, the Reel should show the cover's title. If Instagram offers a grid crop, keep it centred.

### X (x.com)

1. Open the post composer:
   1. Text = `x.text`.
   2. Click the media button → `video.mp4`, and wait for 100 %.
   3. If a thumbnail or cover option appears, use `cover.jpg`. Otherwise skip it: X shows the first frame.
2. Who can reply = Everyone → **Post**. Copy the post's link into `REPORT.md`.
3. Reply to your own post with `pinned_comment`. X has no pinned comments, so a self-reply does the same job.
4. For the first post only: ⋯ → **Pin to your profile**.

After each post, open it and check three things: the video plays, the text is right, and it is on the right
account.

## 7. Phase E: every day after that

The owner hands you one zip per channel per day: `post-<date>-<channel>.zip`. Unzip it into your workspace. It
holds `posts/<date>/<channel>/video.mp4`, `cover.jpg`, `post.json` and `post.md`.

1. Post each channel at its `post_slot_wib` (also in `post.json`). Follow exactly the Phase D steps for all four
   platforms, except that you do not pin X posts to the profile.
2. Before each upload, check that the folder's `<channel>` matches the active account.
3. Add one line per post to the daily log in `REPORT.md`.
4. Do nothing else on the accounts unless the owner asks. That means no replies, no edits to old posts and no
   deletions.

If `post.json` is missing, read `post.md`:

| `post.md` section | Field |
| --- | --- |
| `## YouTube Shorts` → `Title:` | YouTube title |
| `## YouTube Shorts` → `Description:` | YouTube description; then add a blank line, `Sources:` and the bullets of `## Facts and sources`, with the hashtag line moved to the very end |
| `## TikTok` | TikTok caption |
| `## Instagram Reels` | Instagram caption |
| `## X` | X post text |
| `## Cover` | `Frame at N s`: the frame to pick where a platform takes no image |
| `## Pinned comment` | the comment to post and pin (on X, the self-reply) |

Lines in `post.md` may be wrapped. Join a line to the next one unless it ends with `.`, `!` or `?`, or the next line
starts with `#`.

## 8. When something goes wrong

| Problem | What to do |
| --- | --- |
| A handle is taken | Use the next one in the list and log it. If all are taken, `OWNER:` ask for one. |
| Login expired, or a password prompt | `OWNER:` sign in. |
| A code, CAPTCHA, phone or ID request | `OWNER:` and wait. |
| YouTube thumbnail upload is missing | The channel is not verified: `OWNER: verify at youtube.com/verify`. Skip the thumbnail and log a TODO. |
| "Daily custom thumbnail limit reached" | Do it tomorrow; log it. |
| An upload is stuck for over 10 minutes | Reload once and retry once. Then stop and report. |
| A caption is too long | Remove hashtags from the end; log it. |
| The video is rejected (format, length) | Stop and report it. Do not edit the file. |
| A copyright claim or guidelines notice | Stop and report it. Do not appeal and do not delete anything. |
| A warning about unusual activity, or a block | Stop everything on that platform and report it. |
| The screen differs from this brief | Find the setting with the same meaning. After 2 minutes, log `NOT FOUND` and go on. |

## 9. Reporting

Copy `REPORT_TEMPLATE.md` to `REPORT.md` and fill it in as you go. At the end of each phase, give the owner a short
summary:

- what is done, with links;
- what failed and why;
- the `OWNER TODO` list.

Keep it factual. If you skipped something, say so.
