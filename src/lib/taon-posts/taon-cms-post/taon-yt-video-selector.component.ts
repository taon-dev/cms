import {
  ChangeDetectionStrategy,
  Component,
  inject,
  signal,
} from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { Translation } from '@taon-dev/i18n/src';
import { Taon } from 'taon/src';

import type { TaonCmsYoutubeVideoSearchResult } from '../../taon-cms-content/taon-cms-content.models';
import { TaonCmsContentApiService } from '../../taon-cms-content/taon-cms-content-api.service';
import {
  parseYoutubeVideoId,
  youtubeThumbnailUrl,
  youtubeWatchUrl,
} from '../../taon-cms-content/taon-cms-youtube';
import { TaonCmsYoutubeVideoComponent } from './taon-cms-youtube-video.component';

const t = Translation.for(Taon.__FILE_RELATIVE_PATH, Taon.LANG_IMPORT_MAP);

export interface TaonYoutubeVideoSelectorData {
  selectedVideoId: string | null;
}

@Component({
  selector: 'taon-yt-video-selector',
  standalone: true,
  templateUrl: './taon-yt-video-selector.component.html',
  styleUrls: ['./taon-yt-video-selector.component.scss'],
  imports: [
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatProgressBarModule,
    TaonCmsYoutubeVideoComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [TaonCmsContentApiService],
})
export class TaonYoutubeVideoSelectorComponent {
  readonly t = t.for(this);
  readonly searchText = signal('');
  readonly directEntry = signal('');
  readonly results = signal<TaonCmsYoutubeVideoSearchResult[]>([]);
  readonly selected = signal<TaonCmsYoutubeVideoSearchResult | null>(null);
  readonly searching = signal(false);
  readonly error = signal('');
  readonly directEntryError = signal('');

  private readonly api = inject(TaonCmsContentApiService);
  private readonly data = inject<TaonYoutubeVideoSelectorData>(MAT_DIALOG_DATA);
  readonly dialogRef = inject(
    MatDialogRef<
      TaonYoutubeVideoSelectorComponent,
      TaonCmsYoutubeVideoSearchResult
    >,
  );

  constructor() {
    if (this.data.selectedVideoId) {
      const videoId = this.data.selectedVideoId;
      this.selected.set({
        videoId,
        title: this.t.gettext('Current YouTube video'),
        thumbnailUrl: youtubeThumbnailUrl(videoId),
        watchUrl: youtubeWatchUrl(videoId),
      });
    }
  }

  updateSearch(event: Event): void {
    if (event.target instanceof HTMLInputElement) {
      this.searchText.set(event.target.value);
    }
  }

  updateDirectEntry(event: Event): void {
    if (event.target instanceof HTMLInputElement) {
      this.directEntry.set(event.target.value);
      this.directEntryError.set('');
    }
  }

  async search(): Promise<void> {
    const query = this.searchText().trim();
    if (!query || this.searching()) {
      return;
    }
    this.searching.set(true);
    this.error.set('');
    try {
      this.results.set(await this.api.searchYoutubeVideos(query));
      if (!this.results().length) {
        this.error.set(this.t.gettext('No YouTube videos were found.'));
      }
    } catch (error: unknown) {
      console.error('[taon-yt-video-selector] YouTube search failed', error);
      this.error.set(
        this.t.gettext(
          'YouTube search failed. You can still paste a video URL or ID below.',
        ),
      );
    } finally {
      this.searching.set(false);
    }
  }

  useDirectEntry(): void {
    const videoId = parseYoutubeVideoId(this.directEntry());
    if (!videoId) {
      this.directEntryError.set(
        this.t.gettext(
          'Enter a valid YouTube video URL or 11-character video ID.',
        ),
      );
      return;
    }
    this.directEntryError.set('');
    this.selected.set({
      videoId,
      title: this.t.gettext('YouTube video [[ videoId ]]', { videoId }),
      thumbnailUrl: youtubeThumbnailUrl(videoId),
      watchUrl: youtubeWatchUrl(videoId),
    });
  }

  select(video: TaonCmsYoutubeVideoSearchResult): void {
    this.selected.set(video);
  }

  confirm(): void {
    const selection = this.selected();
    if (selection) {
      this.dialogRef.close(selection);
    }
  }
}
