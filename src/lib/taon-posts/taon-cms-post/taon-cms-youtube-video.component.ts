import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  signal,
} from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';
import { MatIconModule } from '@angular/material/icon';
import { Translation } from '@taon-dev/i18n/src';
import { Taon } from 'taon/src';

import { youtubeThumbnailUrl } from '../../taon-cms-content/taon-cms-youtube';

const t = Translation.for(Taon.__FILE_RELATIVE_PATH, Taon.LANG_IMPORT_MAP);

@Component({
  selector: 'taon-cms-youtube-video',
  standalone: true,
  imports: [MatIconModule],
  template: `
    @if (playing()) {
      <iframe
        [src]="embedUrl()"
        [title]="title()"
        allow="autoplay; encrypted-media; picture-in-picture; web-share"
        referrerpolicy="strict-origin-when-cross-origin"
        allowfullscreen></iframe>
    } @else {
      <button
        class="youtube-preview"
        type="button"
        [attr.aria-label]="
          t.gettext('Play video: [[ title ]]', { title: title() })
        "
        (click)="play()">
        <img [src]="thumbnail()" [alt]="title()" />
        <span class="play-button">
          <mat-icon aria-hidden="true">play_arrow</mat-icon>
          <span>{{ t.gettext('Play video') }}</span>
        </span>
      </button>
    }
  `,
  styles: [`
    :host { display: block; width: 100%; }
    .youtube-preview, iframe {
      display: block;
      width: 100%;
      aspect-ratio: 16 / 9;
      border: 0;
      background: #000;
    }
    .youtube-preview {
      position: relative;
      overflow: hidden;
      padding: 0;
      cursor: pointer;
    }
    img { display: block; width: 100%; height: 100%; object-fit: cover; }
    .play-button {
      position: absolute;
      inset: 0;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: .5rem;
      color: #fff;
      background: rgb(0 0 0 / 35%);
      font-weight: 600;
    }
    .play-button mat-icon { width: 3rem; height: 3rem; font-size: 3rem; }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TaonCmsYoutubeVideoComponent {
  readonly t = t.for(this);
  readonly videoId = input.required<string>();
  readonly title = input('YouTube video');
  readonly thumbnailUrl = input('');
  readonly playing = signal(false);

  private readonly sanitizer = inject(DomSanitizer);

  readonly thumbnail = computed(
    () => this.thumbnailUrl() || youtubeThumbnailUrl(this.videoId()),
  );

  readonly embedUrl = computed(() =>
    this.sanitizer.bypassSecurityTrustResourceUrl(
      `https://www.youtube-nocookie.com/embed/${encodeURIComponent(this.videoId())}?autoplay=1&rel=0`,
    ),
  );

  play(): void {
    this.playing.set(true);
  }
}
