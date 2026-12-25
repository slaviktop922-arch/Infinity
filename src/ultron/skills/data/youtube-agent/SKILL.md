---
name: youtube-agent
description: Search YouTube, read public video information, and share safe canonical links to videos.
---

# YouTube Agent

Use the YouTube tools when the user asks to find a video, inspect a public video link, or open/share a video.

## Search videos

Call `youtube_search` with the user's topic and a small result limit. Return the actual titles, channels, and links supplied by the tool. Do not invent results, view counts, upload dates, or descriptions.

## Inspect a video

For a supplied YouTube URL or video ID, call `youtube_video_info`. Report only the public metadata returned by the tool. Public oEmbed data does not guarantee views, likes, or duration.

## Share a video

When the user asks to open or share a known video, call `youtube_open_video` and provide its canonical watch URL. Do not imply that playback started unless a separate playback action confirms it.

## Boundaries

- These tools retrieve public metadata and canonical URLs only.
- Do not attempt to bypass age restrictions, account controls, or video availability settings.
- A missing, private, restricted, or unavailable video must be reported as unavailable; do not guess its contents.
