import { describe, expect, it } from 'vitest';

import {
  parseYoutubePlaylistId,
  parseYoutubeVideoId,
  youtubeThumbnailUrl,
  youtubeWatchUrl,
} from './taon-cms-youtube';
import {
  parseYoutubePlaylistContinuation,
  parseYoutubePlaylistPage,
  parseYoutubeSearchPage,
} from './taon-cms-youtube-fetch';

describe('YouTube URL helpers', () => {
  it('accepts video IDs and supported YouTube watch, short, and embed URLs', () => {
    const videoId = 'dQw4w9WgXcQ';
    expect(parseYoutubeVideoId(videoId)).toBe(videoId);
    expect(
      parseYoutubeVideoId(`https://www.youtube.com/watch?v=${videoId}&t=10`),
    ).toBe(videoId);
    expect(parseYoutubeVideoId(`https://youtu.be/${videoId}`)).toBe(videoId);
    expect(
      parseYoutubeVideoId(`https://www.youtube.com/embed/${videoId}`),
    ).toBe(videoId);
    expect(
      parseYoutubeVideoId(`https://youtube.com/shorts/${videoId}`),
    ).toBe(videoId);
  });

  it('rejects invalid IDs and returns canonical watch and thumbnail URLs', () => {
    expect(parseYoutubeVideoId('https://example.com/watch?v=dQw4w9WgXcQ')).toBe(
      null,
    );
    expect(parseYoutubeVideoId('short')).toBeNull();
    expect(youtubeWatchUrl('dQw4w9WgXcQ')).toBe(
      'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
    );
    expect(youtubeThumbnailUrl('dQw4w9WgXcQ')).toBe(
      'https://img.youtube.com/vi/dQw4w9WgXcQ/0.jpg',
    );
  });

  it('accepts playlist IDs or YouTube playlist URLs only', () => {
    const playlistId = 'PL1234567890abcdefgh';
    expect(parseYoutubePlaylistId(playlistId)).toBe(playlistId);
    expect(
      parseYoutubePlaylistId(
        `https://www.youtube.com/playlist?list=${playlistId}`,
      ),
    ).toBe(playlistId);
    expect(
      parseYoutubePlaylistId(`https://example.com/playlist?list=${playlistId}`),
    ).toBeNull();
  });

  it('extracts ordered search and playlist entries without adjacent recommendations', () => {
    const first = {
      videoId: 'dQw4w9WgXcQ',
      title: { runs: [{ text: 'First video' }] },
      thumbnail: { thumbnails: [{ url: 'https://img.youtube.com/first.jpg' }] },
    };
    const second = {
      videoId: 'abcdefghijk',
      title: { simpleText: 'Second video' },
      thumbnail: { thumbnails: [{ url: 'https://img.youtube.com/second.jpg' }] },
    };
    const searchHtml = `<script>var ytInitialData = ${JSON.stringify({
      contents: [
        { videoRenderer: first },
        { playlistVideoRenderer: second },
      ],
    })};</script>`;
    expect(parseYoutubeSearchPage(searchHtml).map(video => video.title)).toEqual(
      ['First video'],
    );

    const playlistHtml = `<script>var ytInitialData = ${JSON.stringify({
      playlistVideoListRenderer: {
        contents: [
          { playlistVideoRenderer: first },
          {
            continuationItemRenderer: {
              continuationEndpoint: {
                continuationCommand: { token: 'next-page-token' },
              },
            },
          },
          { videoRenderer: second },
        ],
      },
    })};</script>`;
    const playlistPage = parseYoutubePlaylistPage(playlistHtml);
    expect(playlistPage.videos.map(video => video.title)).toEqual([
      'First video',
    ]);
    expect(playlistPage.continuation).toBe('next-page-token');
    expect(
      parseYoutubePlaylistContinuation({
        contents: [{ playlistVideoRenderer: second }],
      }).videos.map(video => video.title),
    ).toEqual(['Second video']);
  });
});
