import type { TaonCmsYoutubeVideoSearchResult } from './taon-cms-content.models';

const youtubeVideoIdPattern = /^[A-Za-z0-9_-]{11}$/;

export function parseYoutubeVideoId(value: string): string | null {
  const input = value.trim();
  if (youtubeVideoIdPattern.test(input)) {
    return input;
  }
  try {
    const url = new URL(input);
    const host = url.hostname.toLowerCase().replace(/^www\./, '');
    let id: string | null = null;
    if (host === 'youtu.be') {
      id = url.pathname.split('/').filter(Boolean)[0] ?? null;
    } else if (
      host === 'youtube.com' ||
      host === 'm.youtube.com' ||
      host === 'youtube-nocookie.com'
    ) {
      if (url.pathname === '/watch') {
        id = url.searchParams.get('v');
      } else {
        id = url.pathname.match(/^\/(?:embed|shorts|live)\/([^/?]+)/)?.[1] ?? null;
      }
    }
    return id && youtubeVideoIdPattern.test(id) ? id : null;
  } catch {
    return null;
  }
}

export function youtubeWatchUrl(videoId: string): string {
  if (!youtubeVideoIdPattern.test(videoId)) {
    throw new Error('The YouTube video ID is invalid.');
  }
  return `https://www.youtube.com/watch?v=${videoId}`;
}

export function youtubeThumbnailUrl(videoId: string): string {
  if (!youtubeVideoIdPattern.test(videoId)) {
    throw new Error('The YouTube video ID is invalid.');
  }
  return `https://img.youtube.com/vi/${videoId}/0.jpg`;
}

export function parseYoutubePlaylistId(value: string): string | null {
  const input = value.trim();
  if (/^[A-Za-z0-9_-]{10,120}$/.test(input)) {
    return input;
  }
  try {
    const url = new URL(input);
    const host = url.hostname.toLowerCase().replace(/^www\./, '');
    if (
      !['youtube.com', 'm.youtube.com', 'music.youtube.com'].includes(host)
    ) {
      return null;
    }
    const playlistId = url.searchParams.get('list');
    return playlistId && /^[A-Za-z0-9_-]{10,120}$/.test(playlistId)
      ? playlistId
      : null;
  } catch {
    return null;
  }
}

export function youtubeSearchResult(
  videoId: string,
  title: string,
  thumbnailUrl: string,
): TaonCmsYoutubeVideoSearchResult {
  return {
    videoId,
    title,
    thumbnailUrl,
    watchUrl: youtubeWatchUrl(videoId),
  };
}
