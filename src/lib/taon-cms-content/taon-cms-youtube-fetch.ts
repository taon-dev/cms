//#region @backend
import type {
  TaonCmsYoutubePlaylistResult,
  TaonCmsYoutubeThumbnail,
  TaonCmsYoutubeVideoSearchResult,
} from './taon-cms-content.models';
import {
  youtubeSearchResult,
  youtubeThumbnailUrl,
} from './taon-cms-youtube';

const youtubeRequestHeaders = {
  'Accept-Language': 'en-US,en;q=0.9',
  'User-Agent':
    'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
};

function extractJsonObject(source: string, from: number): unknown | null {
  const start = source.indexOf('{', from);
  if (start < 0) {
    return null;
  }
  let depth = 0;
  let inString = false;
  let escaped = false;
  for (let index = start; index < source.length; index += 1) {
    const character = source[index];
    if (inString) {
      if (escaped) {
        escaped = false;
      } else if (character === '\\') {
        escaped = true;
      } else if (character === '"') {
        inString = false;
      }
      continue;
    }
    if (character === '"') {
      inString = true;
    } else if (character === '{') {
      depth += 1;
    } else if (character === '}') {
      depth -= 1;
      if (depth === 0) {
        try {
          return JSON.parse(source.slice(start, index + 1));
        } catch {
          return null;
        }
      }
    }
  }
  return null;
}

function initialData(html: string): unknown {
  const marker = /(?:var\s+)?ytInitialData\s*=\s*/.exec(html);
  const data = marker
    ? extractJsonObject(html, marker.index + marker[0].length)
    : null;
  if (!data) {
    throw new Error('YouTube did not return a readable results page.');
  }
  return data;
}

export function parseYoutubeSearchPage(
  html: string,
): TaonCmsYoutubeVideoSearchResult[] {
  const results: TaonCmsYoutubeVideoSearchResult[] = [];
  collectVideoRenderers(initialData(html), results, new Set());
  return results.slice(0, 20);
}

export function parseYoutubePlaylistPage(html: string): {
  videos: TaonCmsYoutubeVideoSearchResult[];
  continuation: string | null;
} {
  const data = initialData(html);
  const videos: TaonCmsYoutubeVideoSearchResult[] = [];
  collectVideoRenderers(data, videos, new Set(), true);
  return { videos, continuation: findContinuation(data) };
}

export function parseYoutubePlaylistContinuation(data: unknown): {
  videos: TaonCmsYoutubeVideoSearchResult[];
  continuation: string | null;
} {
  const videos: TaonCmsYoutubeVideoSearchResult[] = [];
  collectVideoRenderers(data, videos, new Set(), true);
  return { videos, continuation: findContinuation(data) };
}

function innertubeConfig(html: string): {
  key: string;
  context: Record<string, unknown>;
} {
  const key = html.match(/"INNERTUBE_API_KEY"\s*:\s*"([^"]+)"/)?.[1];
  const contextMarker = /"INNERTUBE_CONTEXT"\s*:\s*/.exec(html);
  const context = contextMarker
    ? extractJsonObject(html, contextMarker.index + contextMarker[0].length)
    : null;
  if (
    !key ||
    !context ||
    typeof context !== 'object' ||
    Array.isArray(context)
  ) {
    throw new Error('YouTube pagination information was unavailable.');
  }
  return { key, context: context as Record<string, unknown> };
}

function textValue(value: unknown): string {
  if (!value || typeof value !== 'object') {
    return '';
  }
  const record = value as Record<string, unknown>;
  if (typeof record.simpleText === 'string') {
    return record.simpleText;
  }
  if (Array.isArray(record.runs)) {
    return record.runs
      .map(run =>
        run && typeof run === 'object' &&
        typeof (run as Record<string, unknown>).text === 'string'
          ? (run as Record<string, string>).text
          : '',
      )
      .join('');
  }
  return '';
}

function collectVideoRenderers(
  value: unknown,
  results: TaonCmsYoutubeVideoSearchResult[],
  seen: Set<string>,
  playlist = false,
): void {
  if (!value || typeof value !== 'object') {
    return;
  }
  if (Array.isArray(value)) {
    for (const item of value) {
      collectVideoRenderers(item, results, seen, playlist);
    }
    return;
  }
  const record = value as Record<string, unknown>;
  const renderer = playlist
    ? record.playlistVideoRenderer
    : record.videoRenderer;
  if (renderer && typeof renderer === 'object') {
    const entry = renderer as Record<string, unknown>;
    const videoId = entry.videoId;
    const title = textValue(entry.title);
    const thumbnails = (entry.thumbnail as Record<string, unknown> | undefined)
      ?.thumbnails;
    const thumbnailUrl = Array.isArray(thumbnails)
      ? (thumbnails.at(-1) as Record<string, unknown> | undefined)?.url
      : '';
    if (
      typeof videoId === 'string' &&
      /^[A-Za-z0-9_-]{11}$/.test(videoId) &&
      title &&
      !seen.has(videoId)
    ) {
      seen.add(videoId);
      results.push(
        youtubeSearchResult(
          videoId,
          title,
          typeof thumbnailUrl === 'string'
            ? thumbnailUrl
            : youtubeThumbnailUrl(videoId),
        ),
      );
    }
  }
  for (const child of Object.values(record)) {
    collectVideoRenderers(child, results, seen, playlist);
  }
}

function findContinuation(value: unknown): string | null {
  if (!value || typeof value !== 'object') {
    return null;
  }
  if (Array.isArray(value)) {
    for (const item of value) {
      const continuation = findContinuation(item);
      if (continuation) {
        return continuation;
      }
    }
    return null;
  }
  const record = value as Record<string, unknown>;
  const command = record.continuationCommand;
  if (
    command &&
    typeof command === 'object' &&
    typeof (command as Record<string, unknown>).token === 'string'
  ) {
    return (command as Record<string, string>).token;
  }
  const next = record.nextContinuationData;
  if (
    next &&
    typeof next === 'object' &&
    typeof (next as Record<string, unknown>).continuation === 'string'
  ) {
    return (next as Record<string, string>).continuation;
  }
  for (const child of Object.values(record)) {
    const continuation = findContinuation(child);
    if (continuation) {
      return continuation;
    }
  }
  return null;
}

async function fetchYoutubePage(url: string): Promise<string> {
  const response = await fetch(url, {
    headers: youtubeRequestHeaders,
    signal: AbortSignal.timeout(20_000),
  });
  if (!response.ok) {
    throw new Error(`YouTube returned HTTP ${response.status}.`);
  }
  return response.text();
}

async function fetchContinuation(
  key: string,
  context: Record<string, unknown>,
  continuation: string,
): Promise<unknown> {
  const response = await fetch(
    `https://www.youtube.com/youtubei/v1/browse?key=${encodeURIComponent(key)}`,
    {
      method: 'POST',
      headers: {
        ...youtubeRequestHeaders,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ context, continuation }),
      signal: AbortSignal.timeout(20_000),
    },
  );
  if (!response.ok) {
    throw new Error(`YouTube playlist page returned HTTP ${response.status}.`);
  }
  return response.json();
}

export async function searchYoutubeVideos(
  query: string,
): Promise<TaonCmsYoutubeVideoSearchResult[]> {
  const trimmed = query.trim();
  if (!trimmed || trimmed.length > 200) {
    throw new Error('Enter a search term of 1 to 200 characters.');
  }
  const html = await fetchYoutubePage(
    `https://www.youtube.com/results?search_query=${encodeURIComponent(trimmed)}`,
  );
  return parseYoutubeSearchPage(html);
}

export async function getYoutubePlaylist(
  playlistId: string,
): Promise<TaonCmsYoutubePlaylistResult> {
  const html = await fetchYoutubePage(
    `https://www.youtube.com/playlist?list=${encodeURIComponent(playlistId)}`,
  );
  const firstPage = parseYoutubePlaylistPage(html);
  const videos = firstPage.videos;
  const seen = new Set<string>();
  for (const video of videos) {
    seen.add(video.videoId);
  }
  let continuation = firstPage.continuation;
  let complete = true;
  let warning: string | undefined;
  const pageTokens = new Set<string>();

  for (let page = 0; continuation && page < 40; page += 1) {
    if (pageTokens.has(continuation)) {
      complete = false;
      warning = 'YouTube repeated a playlist page; retrieval stopped early.';
      break;
    }
    pageTokens.add(continuation);
    try {
      const next = await fetchContinuation(
        innertubeConfig(html).key,
        innertubeConfig(html).context,
        continuation,
      );
      const nextPage = parseYoutubePlaylistContinuation(next);
      for (const video of nextPage.videos) {
        if (!seen.has(video.videoId)) {
          seen.add(video.videoId);
          videos.push(video);
        }
      }
      continuation = nextPage.continuation;
    } catch (error: unknown) {
      complete = false;
      warning =
        error instanceof Error
          ? `Playlist retrieval stopped early: ${error.message}`
          : 'Playlist retrieval stopped early because a page could not be loaded.';
      break;
    }
  }
  if (continuation && complete) {
    complete = false;
    warning = 'Playlist retrieval stopped after the maximum page limit.';
  }
  return { videos, complete, ...(warning ? { warning } : {}) };
}

export async function getYoutubeThumbnail(
  videoId: string,
): Promise<TaonCmsYoutubeThumbnail> {
  const response = await fetch(youtubeThumbnailUrl(videoId), {
    headers: youtubeRequestHeaders,
    signal: AbortSignal.timeout(15_000),
  });
  if (!response.ok) {
    throw new Error(`YouTube thumbnail returned HTTP ${response.status}.`);
  }
  const contentType = response.headers.get('content-type')?.split(';')[0];
  if (!contentType?.startsWith('image/')) {
    throw new Error('YouTube returned an invalid thumbnail image.');
  }
  const bytes = new Uint8Array(await response.arrayBuffer());
  if (!bytes.length || bytes.length > 5 * 1024 * 1024) {
    throw new Error('The YouTube thumbnail is empty or too large.');
  }
  return {
    contentType,
    base64: Buffer.from(bytes).toString('base64'),
  };
}

//#endregion
