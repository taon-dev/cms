import { Taon } from 'taon/src';

import type { TaonCmsContentFields } from './taon-cms-content.models';
import { TaonCmsContentType } from './taon-cms-content.models';

export function contentError(message: string, status = 400): never {
  Taon.error({ message, status });
  throw new Error(message);
}

export function requireContentId(value: number, name = 'contentId'): void {
  if (!Number.isSafeInteger(value) || value <= 0) {
    contentError(`${name} must be a positive integer.`);
  }
}

export function requireContentVersion(
  value: number,
  name = 'expectedVersion',
): void {
  if (!Number.isSafeInteger(value) || value < 0) {
    contentError(`${name} must be a non-negative integer.`);
  }
}

export function validateContentInput(
  input: Partial<TaonCmsContentFields> & {
    tagIds?: number[];
    relatedPostIds?: number[];
    permissionIds?: number[];
  },
  creating = false,
): void {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    contentError('Content must be an object.');
  }
  if (
    input.type !== undefined &&
    !Object.values(TaonCmsContentType).includes(input.type)
  ) {
    contentError(
      'type must be normal, video, youtube-video, audio, attachment, or json-table.',
    );
  }
  for (const field of ['title', 'slug'] as const) {
    if (creating || input[field] !== undefined) {
      if (typeof input[field] !== 'string' || !input[field].trim()) {
        contentError(`${field} must be a non-empty string.`);
      }
    }
  }
  for (const field of [
    'body',
    'excerpt',
    'videoKey',
    'youtubeVideoId',
    'youtubeVideoUrl',
    'audioKey',
    'attachmentKey',
    'thumbnailKey',
  ] as const) {
    if (
      input[field] !== undefined &&
      input[field] !== null &&
      typeof input[field] !== 'string'
    ) {
      contentError(`${field} must be a string or null.`);
    }
  }
  if (
    input.youtubeVideoId !== undefined &&
    input.youtubeVideoId !== null &&
    !/^[A-Za-z0-9_-]{11}$/.test(input.youtubeVideoId)
  ) {
    contentError('youtubeVideoId must be a valid YouTube video ID.');
  }
  if (
    input.youtubeVideoUrl !== undefined &&
    input.youtubeVideoUrl !== null &&
    (typeof input.youtubeVideoId !== 'string' ||
      input.youtubeVideoUrl !==
        `https://www.youtube.com/watch?v=${input.youtubeVideoId}`)
  ) {
    contentError('youtubeVideoUrl must be the canonical YouTube watch URL.');
  }
  if (
    input.type === TaonCmsContentType.YoutubeVideo &&
    (!input.youtubeVideoId || !input.youtubeVideoUrl)
  ) {
    contentError('YouTube video posts must include a video ID and watch URL.');
  }
  for (const field of ['categoryId', 'authorUserId'] as const) {
    if (input[field] !== undefined && input[field] !== null) {
      requireContentId(input[field], field);
    }
  }
  if (
    input.applyPermissionsToRelatedPosts !== undefined &&
    typeof input.applyPermissionsToRelatedPosts !== 'boolean'
  ) {
    contentError('applyPermissionsToRelatedPosts must be a boolean.');
  }
  if (
    input.applyVisibilityToRelatedPosts !== undefined &&
    typeof input.applyVisibilityToRelatedPosts !== 'boolean'
  ) {
    contentError('applyVisibilityToRelatedPosts must be a boolean.');
  }
  if (
    input.status !== undefined &&
    !['draft', 'published', 'archived'].includes(input.status)
  ) {
    contentError('status must be draft, published, or archived.');
  }
  if (input.publishedAt !== undefined && input.publishedAt !== null) {
    if (
      !(
        input.publishedAt instanceof Date ||
        typeof input.publishedAt === 'string'
      ) ||
      Number.isNaN(new Date(input.publishedAt).getTime())
    ) {
      contentError('publishedAt must be a valid date or null.');
    }
  }
  for (const field of ['tagIds', 'relatedPostIds', 'permissionIds'] as const) {
    const ids = input[field];
    if (ids !== undefined) {
      if (!Array.isArray(ids)) {
        contentError(`${field} must be an array.`);
      }
      for (const id of ids) {
        requireContentId(
          id,
          field === 'tagIds'
            ? 'tagId'
            : field === 'relatedPostIds'
              ? 'relatedPostId'
              : 'permissionId',
        );
      }
    }
  }
}
