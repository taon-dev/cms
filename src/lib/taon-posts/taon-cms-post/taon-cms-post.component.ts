//#region imports
import { CdkDragDrop, DragDropModule, moveItemInArray } from '@angular/cdk/drag-drop';
import { JsonPipe, NgTemplateOutlet } from '@angular/common';
import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  TemplateRef,
  ViewChild,
  computed,
  effect,
  inject,
  input,
  model,
  output,
  signal,
  untracked,
  viewChild,
  OnDestroy,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatChipsModule } from '@angular/material/chips';
import { MatDialog } from '@angular/material/dialog';
import { MatDividerModule } from '@angular/material/divider';
import { MatExpansionModule } from '@angular/material/expansion';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatMenuModule } from '@angular/material/menu';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatRadioModule } from '@angular/material/radio';
import { MatSelectModule } from '@angular/material/select';
import { MatTabsModule } from '@angular/material/tabs';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Translation } from '@taon-dev/i18n/src';
import { TaonPermissionApiService } from '@taon-dev/session/src';
import type { TaonPermissionEntity } from '@taon-dev/session/src';
import {
  editorTableSchema,
  TaonConfirmDialogComponent,
} from '@taon-dev/ui/src';
import { createTableEditor, insertTable } from '@taon-dev/ui/src';
import { Editor, NgxEditorModule, toHTML } from 'ngx-editor';
import type { Toolbar } from 'ngx-editor';
import type { Command } from 'prosemirror-state';
import {
  addRowBefore,
  addRowAfter,
  deleteRow,
  addColumnBefore,
  addColumnAfter,
  deleteColumn,
  deleteTable,
} from 'prosemirror-tables';
import { tableEditing } from 'prosemirror-tables';
import {
  Observable,
  Subscription,
  finalize,
  firstValueFrom,
  forkJoin,
  from,
  of,
  switchMap,
  take,
} from 'rxjs';
import { Taon } from 'taon/src';
import type { TaonStorageObject } from 'taon/src';
import { _ } from 'tnp-core/src';

import type { TaonCmsApplicationHookEntity } from '../../taon-cms-application-hook/taon-cms-application-hook.entity';
import type { TaonCmsApplicationHook } from '../../taon-cms-application-hooks';
import { TaonCmsCategoryApiService } from '../../taon-cms-category/taon-cms-category-api.service';
import type { TaonCmsCategoryEntity } from '../../taon-cms-category/taon-cms-category.entity';
import { TaonCmsCommentsComponent } from '../../taon-cms-comment/taon-cms-comments.component';
import { TaonCmsContentApiService } from '../../taon-cms-content/taon-cms-content-api.service';
import { TaonCmsContentConfigService } from '../../taon-cms-content/taon-cms-content.config.service';
import { TAON_CMS_MAX_UPLOAD_BYTES } from '../../taon-cms-content/taon-cms-content.constants';
import type { TaonCmsContentEntity } from '../../taon-cms-content/taon-cms-content.entity';
import type { TaonCmsUpdateContent } from '../../taon-cms-content/taon-cms-content.models';
import type { TaonCmsContentFields } from '../../taon-cms-content/taon-cms-content.models';
import type {
  TaonCmsPostVersionKind,
  TaonCmsPostVersionLinks,
} from '../../taon-cms-content/taon-cms-content.models';
import { TaonCmsContentType } from '../../taon-cms-content/taon-cms-content.models';
import type { TaonCmsYoutubeVideoSearchResult } from '../../taon-cms-content/taon-cms-content.models';
import { resolveTemplateVariables } from '../../taon-cms-content/taon-cms-template-variables';
import type { TaonCmsTemplateVariable } from '../../taon-cms-content/taon-cms-template-variables';
import { TaonCmsTagApiService } from '../../taon-cms-tag/taon-cms-tag-api.service';
import type { TaonCmsTagEntity } from '../../taon-cms-tag/taon-cms-tag.entity';
import { TaonCmsTaxonomyQuickCreateDialogComponent } from '../../taon-cms-taxonomy-backoffice/taon-cms-taxonomy-quick-create-dialog.component';
import { TaonSpreadsheetTableComponent } from '../../taon-spreadsheet-table/taon-spreadsheet-table.component';
import type { TaonSpreadsheetData } from '../../taon-spreadsheet-table/taon-spreadsheet-table.models';
import { parseSpreadsheetDocument, validateSpreadsheetData } from '../../taon-spreadsheet-table/taon-spreadsheet-table.utils';
import { TaonCmsRevisionChooserComponent } from '../taon-cms-revision-chooser/taon-cms-revision-chooser.component';
import { TaonRelatedPostChooserComponent } from '../taon-related-post-chooser/taon-related-post-chooser.component';
import type { TaonRelatedPostChooserData } from '../taon-related-post-chooser/taon-related-post-chooser.component';

import { extractDocumentHtml } from './taon-cms-document-extractor';
import { TaonCmsEditableDirective } from './taon-cms-editable.directive';
import { TaonCmsPostChoiceDialogComponent } from './taon-cms-post-choice-dialog.component';
import type { TaonCmsPostChoiceDialogData } from './taon-cms-post-choice-dialog.component';
import { TaonCmsPostThumbnailComponent } from './taon-cms-post-thumbnail.component';
import { TaonCmsYoutubeVideoComponent } from './taon-cms-youtube-video.component';
import { TaonYoutubeVideoSelectorComponent } from './taon-yt-video-selector.component';
import type { TaonYoutubeVideoSelectorData } from './taon-yt-video-selector.component';
import type { TaonCmsPostDraft, TaonCmsPostMode } from './taon-cms-post.models';
import {
  parseYoutubePlaylistId,
  youtubeWatchUrl,
} from '../../taon-cms-content/taon-cms-youtube';
import {
  defaultThumbnailKey,
  defaultThumbnailUrl,
  generateVideoThumbnail,
} from './taon-cms-thumbnail';

//#endregion

const t = Translation.for(Taon.__FILE_RELATIVE_PATH, Taon.LANG_IMPORT_MAP);

interface RelatedChildFileSelection {
  id: number;
  file: File;
  status: 'pending' | 'processing' | 'success' | 'error';
  progress: number;
  error: string;
  createdTitle?: string;
  uploads?: {
    source?: TaonStorageObject;
    thumbnail?: TaonStorageObject;
  };
}

@Component({
  selector: 'taon-cms-post',
  templateUrl: './taon-cms-post.component.html',
  styleUrls: ['./taon-cms-post.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    MatButtonModule,
    MatCheckboxModule,
    MatCardModule,
    MatExpansionModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatMenuModule,
    MatTabsModule,
    NgxEditorModule,
    MatChipsModule,
    MatProgressBarModule,
    MatRadioModule,
    MatSelectModule,
    MatTooltipModule,
    TaonCmsEditableDirective,
    TaonCmsCommentsComponent,
    NgTemplateOutlet,
    MatDividerModule,
    DragDropModule,
    TaonCmsPostThumbnailComponent,
    TaonCmsYoutubeVideoComponent,
    TaonSpreadsheetTableComponent,
    JsonPipe,
  ],
  providers: [
    TaonCmsContentApiService,
    TaonCmsContentConfigService,
    TaonPermissionApiService,
    TaonCmsCategoryApiService,
    TaonCmsTagApiService,
  ],
})
export class TaonCmsPostComponent implements AfterViewInit, OnDestroy {
  //#region fields and getters
  readonly t = t.for(this);

  readonly contentType = TaonCmsContentType;

  readonly post = input<TaonCmsContentEntity | null>(null);

  readonly mode = model<TaonCmsPostMode>('view');

  readonly changed = output<TaonCmsContentEntity>();

  readonly deleted = output<TaonCmsContentEntity>();

  readonly editPostRequested = output<TaonCmsContentEntity>();

  readonly duplicated = output<TaonCmsContentEntity>();

  readonly cancelled = output<void>();

  readonly actionButtonsTemplate = output<TemplateRef<unknown>>();

  @ViewChild('actionButtonsTemplate')
  private readonly actionButtonsTemplateRef?: TemplateRef<unknown>;

  readonly currentPost = signal<TaonCmsContentEntity | null>(null);

  readonly placeholderShortIntro = this.t.signal.gettext(
    'A short introduction...',
  );

  readonly placeholderTitle = this.t.signal.gettext('Title');

  readonly visibilityInheritedTooltip = this.t.signal.gettext(
    'Visibility inherited from parent',
  );

  readonly placeholderTellYourStory =
    this.t.signal.gettext('Tell your story...');

  readonly draft = signal<TaonCmsPostDraft>({
    type: TaonCmsContentType.Normal,
    title: '',
    slug: '',
    excerpt: '',
    body: '',
    videoKey: null,
    youtubeVideoId: null,
    youtubeVideoUrl: null,
    audioKey: null,
    attachmentKey: null,
    thumbnailKey: null,
    categoryId: null,
    tagIds: [],
  });

  readonly jsonTableData = signal<TaonSpreadsheetData>({
    version: 1,
    columns: [],
    rows: [],
  });

  readonly jsonTableValidationError = signal('');

  readonly postTypes = [
    {
      value: TaonCmsContentType.Normal,
      label: this.t.gettext('Normal post'),
    },
    { value: TaonCmsContentType.Video, label: this.t.gettext('Video post') },
    {
      value: TaonCmsContentType.YoutubeVideo,
      label: this.t.gettext('YouTube Video'),
    },
    { value: TaonCmsContentType.Audio, label: this.t.gettext('Audio post') },
    {
      value: TaonCmsContentType.Attachment,
      label: this.t.gettext('Attachment post'),
    },
    {
      value: TaonCmsContentType.JsonTable,
      label: this.t.gettext('JSON Table post'),
    },
  ];

  readonly currentPostType = computed(
    () =>
      this.postTypes.find(type => type.value === this.draft().type) ??
      this.postTypes[0],
  );

  readonly currentPostTypeIcon = computed(() => {
    switch (this.draft().type) {
      case TaonCmsContentType.Video:
        return 'video_library';
      case TaonCmsContentType.YoutubeVideo:
        return 'smart_display';
      case TaonCmsContentType.Audio:
        return 'audiotrack';
      case TaonCmsContentType.Attachment:
        return 'attach_file';
      case TaonCmsContentType.JsonTable:
        return 'table_chart';
      default:
        return 'article';
    }
  });

  private readonly mediaAttachments = [
    {
      type: TaonCmsContentType.Video,
      key: 'videoKey',
      heading: this.t.gettext('Video Attachment'),
      uploadLabel: this.t.gettext('Upload video'),
      accept: 'video/*',
    },
    {
      type: TaonCmsContentType.Audio,
      key: 'audioKey',
      heading: this.t.gettext('Audio Attachment'),
      uploadLabel: this.t.gettext('Upload audio'),
      accept: 'audio/*',
    },
    {
      type: TaonCmsContentType.Attachment,
      key: 'attachmentKey',
      heading: this.t.gettext('File Attachment'),
      uploadLabel: this.t.gettext('Upload file'),
      accept: '',
    },
  ] as const;

  protected readonly tableCommands = [
    { label: 'Add row above', command: addRowBefore },
    { label: 'Add row below', command: addRowAfter },
    { label: 'Delete row', command: deleteRow },
    { label: 'Add column before', command: addColumnBefore },
    { label: 'Add column after', command: addColumnAfter },
    { label: 'Delete column', command: deleteColumn },
    { label: 'Delete table', command: deleteTable },
  ];

  readonly mediaAttachment = computed(() =>
    this.mediaAttachments.find(media => media.type === this.draft().type),
  );

  readonly playlistId = signal('');

  readonly playlistImportLoading = signal(false);

  readonly playlistImportProgress = signal(0);

  readonly playlistImportStatus = signal('');

  readonly playlistImportWarning = signal('');

  readonly playlistImportError = signal('');

  readonly busy = signal(false);

  readonly thumbnailPreviewUrl = signal('');

  readonly youtubePlayerThumbnailUrl = computed(() =>
    this.draft().thumbnailKey &&
    !this.draft().thumbnailKey!.startsWith('cms-placeholder:')
      ? this.thumbnailPreviewUrl()
      : '',
  );

  readonly thumbnailError = signal('');

  private readonly thumbnailReference = computed(
    () => this.draft().thumbnailKey,
  );

  private readonly thumbnailSlug = computed(() => this.draft().slug);

  readonly taxonomyLoading = signal(false);

  readonly taxonomyError = signal('');

  readonly categories = signal<TaonCmsCategoryEntity[]>([]);

  readonly tags = signal<TaonCmsTagEntity[]>([]);

  readonly tagSearch = signal('');

  readonly filteredTags = computed(() => {
    const query = this.tagSearch().trim().toLowerCase();
    return this.tags().filter(
      tag =>
        !this.draft().tagIds.includes(tag.id) &&
        `${tag.name} ${tag.slug}`.toLowerCase().includes(query),
    );
  });

  readonly selectedTags = computed(() =>
    this.tags().filter(tag => this.draft().tagIds.includes(tag.id)),
  );

  private readonly categoryApi = inject(TaonCmsCategoryApiService);

  private readonly tagApi = inject(TaonCmsTagApiService);

  private taxonomyLoad?: Subscription;

  private editorSession = 0;

  private thumbnailObjectUrl = '';

  private readonly stagedThumbnail = signal<{
    key: string | null;
    url: string;
  } | null>(null);

  readonly uploading = signal(false);

  readonly uploadProgress = signal(0);

  private mediaUploadAbort: AbortController | null = null;

  private childUploadAbort: AbortController | null = null;

  readonly childUploadRunning = signal(false);

  readonly mediaPreviewUrl = signal('');

  readonly mediaPreviewLoading = signal(false);

  readonly mediaPreviewError = signal('');

  private readonly mediaFileNames = signal<Record<string, string>>({});

  private readonly uploadedMediaPreview = signal<{
    key: string;
    url: string;
    fileName: string;
  } | null>(null);

  private mediaPreviewRequest = 0;

  private mediaPreviewSignature = '';

  readonly dialogOpen = signal(false);

  readonly error = signal('');

  readonly relatedPosts = signal<TaonCmsContentEntity[]>([]);

  readonly relatedPostsLoading = signal(false);

  readonly relatedPostsError = signal('');

  readonly childTitlePrefix = signal('');

  readonly childFiles = signal<RelatedChildFileSelection[]>([]);

  readonly childBatchError = signal('');

  readonly canUploadRelatedChildren = computed(
    () =>
      !!this.currentPost() &&
      !!this.childTitlePrefix().trim() &&
      !this.relatedPostsLoading() &&
      !this.relatedPostsError() &&
      !this.busy() &&
      !this.dialogOpen() &&
      this.childFiles().some(file => file.status !== 'success'),
  );

  readonly childOverallProgress = computed(() => {
    const files = this.childFiles();
    return files.length
      ? Math.round(
          files.reduce(
            (total, file) =>
              total +
              (file.status === 'success' ? 100 : Math.max(0, file.progress)),
            0,
          ) / files.length,
        )
      : 0;
  });

  readonly childTitlePreviews = computed(() => {
    const prefix = this.childTitlePrefix().trim();
    let highest = 0;
    if (prefix) {
      for (const post of this.relatedPosts()) {
        const titlePrefix = `${prefix} `;
        if (!post.title.startsWith(titlePrefix)) {
          continue;
        }
        const suffix = post.title.slice(titlePrefix.length);
        if (/^\d+$/.test(suffix)) {
          const number = Number(suffix);
          if (Number.isSafeInteger(number)) {
            highest = Math.max(highest, number);
          }
        }
      }
    }
    return this.childFiles().map(file => {
      if (file.status === 'success' && file.createdTitle) {
        return file.createdTitle;
      }
      highest += 1;
      return prefix ? `${prefix} ${String(highest).padStart(2, '0')}` : '';
    });
  });

  private childFileSequence = 0;

  private childTitlePrefixParentId: number | null = null;

  private childTitlePrefixEdited = false;

  readonly parentPost = signal<TaonCmsContentEntity | null>(null);

  readonly parentPostLoading = signal(false);

  readonly parentPostError = signal('');

  readonly postVersionLinks = signal<TaonCmsPostVersionLinks>({
    publicVersionPost: null,
    privateVersionPost: null,
  });

  readonly postVersionLinksLoading = signal(false);

  readonly postVersionLinksError = signal('');

  readonly canEditPublicVersion = computed(() => {
    const status = this.currentPost()?.status;
    return (
      (status === 'draft' || status === 'archived') &&
      !this.postVersionLinksLoading() &&
      !this.postVersionLinksError()
    );
  });

  readonly canEditPrivateVersion = computed(
    () =>
      this.currentPost()?.status === 'published' &&
      !this.postVersionLinksLoading() &&
      !this.postVersionLinksError(),
  );

  readonly applicationHooks = signal<TaonCmsApplicationHookEntity[]>([]);

  readonly applicationHooksLoading = signal(false);

  readonly applicationHooksError = signal('');

  readonly useAsApplicationHook = signal(false);

  readonly selectedApplicationHook = signal<TaonCmsApplicationHook | null>(
    null,
  );

  readonly permissions = signal<TaonPermissionEntity[]>([]);

  readonly applyPermissionsToRelatedPosts = signal(false);

  readonly applyVisibilityToRelatedPosts = signal(false);

  readonly visibilitySource = signal<{ id: number; title: string } | null>(
    null,
  );

  readonly visibilityLoading = signal(false);

  readonly visibilityError = signal(false);

  readonly draftStatus = signal<TaonCmsContentFields['status']>('draft');

  readonly subtitleEmpty = computed(() =>
    this.isEmptyContent(this.draft().excerpt),
  );

  readonly descriptionEmpty = computed(() =>
    this.isEmptyContent(this.draft().body),
  );

  readonly permissionSource = signal<{ id: number; title: string } | null>(
    null,
  );

  readonly permissionsLoading = signal(false);

  readonly permissionsError = signal('');

  readonly permissionOptions = signal<TaonPermissionEntity[]>([]);

  readonly permissionOptionsLoading = signal(false);

  readonly permissionOptionsError = signal('');

  readonly selectedPermissionId = signal<number | null>(null);

  readonly availablePermissions = computed(() => {
    const assignedIds = new Set(
      this.permissions().map(permission => permission.id),
    );
    return this.permissionOptions().filter(
      permission => !assignedIds.has(permission.id),
    );
  });

  readonly editing = computed(
    () => this.mode() === 'edit' || this.mode() === 'add',
  );

  readonly canSave = computed(
    () =>
      !!this.draft().title.trim() &&
      !!this.draft().slug.trim() &&
      !this.relatedPostsLoading() &&
      !this.relatedPostsError() &&
      !this.applicationHooksLoading() &&
      !this.applicationHooksError() &&
      (!this.useAsApplicationHook() || !!this.selectedApplicationHook()) &&
      !this.permissionsLoading() &&
      !this.permissionsError() &&
      !this.taxonomyLoading() &&
      !this.taxonomyError() &&
      (this.draft().type !== TaonCmsContentType.JsonTable ||
        !this.jsonTableValidationError()),
  );

  readonly statusLabel = computed(() => {
    const status =
      this.mode() === 'add'
        ? this.draftStatus()
        : (this.currentPost()?.status ?? 'draft');
    switch (status) {
      case 'published':
        return this.t.gettext('Status: Published');
      case 'archived':
        return this.t.gettext('Status: Archived');
      default:
        return this.t.gettext('Status: Draft');
    }
  });

  readonly statusControlDisabled = computed(
    () =>
      this.busy() ||
      this.dialogOpen() ||
      this.visibilityLoading() ||
      this.visibilityError() ||
      !!this.visibilitySource() ||
      (this.mode() === 'edit' && !this.canSave()),
  );

  private readonly api = inject(TaonCmsContentApiService);

  private readonly contentConfig = inject(TaonCmsContentConfigService);

  get requiredSlugs(): string[] {
    return this.contentConfig.requiredSlugs;
  }

  readonly selectedRequiredSlug = computed(() => {
    const slug = this.draft().slug;
    return this.requiredSlugs.includes(slug) ? slug : null;
  });

  readonly contentTab = signal(0);

  readonly contentEditor = signal<Editor | null>(null);

  readonly rawContent =
    viewChild<ElementRef<HTMLTextAreaElement>>('rawContent');

  private loadingEditorContent = false;

  readonly contentToolbar: Toolbar = [
    [{ heading: ['h1', 'h2', 'h3', 'h4', 'h5', 'h6'] }],
    ['bold', 'italic', 'underline', 'strike'],
    ['ordered_list', 'bullet_list'],
    ['blockquote', 'code'],
    ['link', 'image'],
    ['text_color', 'background_color'],
    ['align_left', 'align_center', 'align_right', 'align_justify'],
    ['horizontal_rule', 'format_clear'],
    ['undo', 'redo'],
  ];

  readonly resolvedBody = computed(() => {
    const draft = this.draft();
    return resolveTemplateVariables(draft.body, {
      frontendUrl: this.api.frontendUrl,
      site: { name: this.contentConfig.siteName },
      post: {
        title: draft.title,
        url: draft.slug ? this.api.getPostUrl(draft.slug) : null,
        id: this.currentPost()?.id,
        thumbnailUrl: this.thumbnailPreviewUrl() || null,
      },
    });
  });

  private readonly permissionApi = inject(TaonPermissionApiService);

  private readonly dialog = inject(MatDialog);

  private readonly destroyRef = inject(DestroyRef);

  private relatedPostsLoad?: Subscription;

  private parentPostRequest = 0;

  private visibilityRequest = 0;

  private postVersionLinksRequest = 0;

  private applicationHooksLoad?: Subscription;

  private permissionsLoad?: Subscription;

  protected insertTable(event: MouseEvent): void {
    event.preventDefault();

    const editor = this.contentEditor();

    if (!editor || this.busy() || this.dialogOpen()) {
      return;
    }

    insertTable(editor);
  }
  //#endregion

  //#region methods / ng after view init
  ngAfterViewInit(): void {
    if (this.actionButtonsTemplateRef) {
      this.actionButtonsTemplate.emit(this.actionButtonsTemplateRef);
    }
  }
  //#endregion

  //#region constructor
  constructor() {
    const editor = createTableEditor({
      attributes: {
        'aria-label': this.t.gettext('Post body'),
        style: 'min-height: 20rem',
      },
    });

    this.contentEditor.set(editor);

    const editorChanges = editor.valueChanges.subscribe(document => {
      if (!this.editing() || this.loadingEditorContent) {
        return;
      }

      this.updateDraft('body', toHTML(document, editor.schema));
    });

    // React to post input changes.
    effect(() => {
      const post = this.post();

      untracked(() => {
        this.setPost(post);

        // Synchronize editor only because the POST changed externally.
        this.loadingEditorContent = true;

        try {
          editor.setContent(this.draft().body);
        } finally {
          this.loadingEditorContent = false;
        }
      });
    });

    // Enable/disable editor without recreating it.
    effect(() => {
      const disabled = this.busy() || this.dialogOpen() || !this.editing();

      editor.view.setProps({
        editable: () => !disabled,
      });
    });

    // Load edit-mode dependencies.
    effect(() => {
      if (this.editing()) {
        untracked(() => {
          this.loadApplicationHooks();
          this.loadPermissionOptions();
          this.loadTaxonomy();
        });
      }
    });

    // Thumbnail preview handling.
    effect(onCleanup => {
      const key = this.thumbnailReference();
      const editing = this.editing();
      const slug = editing ? '' : this.thumbnailSlug();
      const staged = this.stagedThumbnail();

      let active = true;

      onCleanup(() => {
        active = false;
      });

      this.thumbnailError.set('');
      this.thumbnailPreviewUrl.set('');

      if (staged && staged.key === key) {
        this.thumbnailPreviewUrl.set(staged.url);
        return;
      }

      if (!key) {
        return;
      }

      const placeholder = defaultThumbnailUrl(key);

      if (placeholder) {
        this.thumbnailPreviewUrl.set(placeholder);
        return;
      }

      if (!editing && !slug) {
        return;
      }

      const load = async () => {
        if (editing) {
          return this.api.getAssetUrl(key);
        }

        try {
          return await this.api.getThumbnailLinkBySlug(slug, true);
        } catch {
          return this.api.getThumbnailLinkBySlug(slug);
        }
      };

      void load()
        .then(url => {
          if (active && !this.destroyRef.destroyed) {
            this.thumbnailPreviewUrl.set(url);
          }
        })
        .catch((error: unknown) => {
          console.error('[taon-cms-post] Unable to load thumbnail', error);

          if (active && !this.destroyRef.destroyed) {
            this.thumbnailError.set(
              this.t.gettext('The thumbnail could not be loaded.'),
            );
          }
        });
    });

    // Media preview handling.
    effect(() => {
      const media = this.mediaAttachment();
      const key = media ? this.draft()[media.key] : null;

      const slug = this.draft().slug;
      const editing = this.editing();

      const viewing = !!this.currentPost() && this.mode() !== 'add';

      const stagedPreview = this.uploadedMediaPreview();

      if ((!editing && !viewing) || !media || !key) {
        this.mediaPreviewSignature = '';
        this.mediaPreviewRequest += 1;
        this.mediaPreviewUrl.set('');
        this.mediaPreviewLoading.set(false);
        this.mediaPreviewError.set('');
        return;
      }

      if (stagedPreview?.key === key) {
        const signature = `upload:${key}:${stagedPreview.url}`;

        if (signature === this.mediaPreviewSignature) {
          return;
        }

        this.mediaPreviewSignature = signature;
        this.mediaPreviewRequest += 1;

        this.mediaPreviewUrl.set(stagedPreview.url);

        this.mediaPreviewLoading.set(false);
        this.mediaPreviewError.set('');

        return;
      }

      if (!slug) {
        this.mediaPreviewSignature = '';
        this.mediaPreviewRequest += 1;
        this.mediaPreviewUrl.set('');
        this.mediaPreviewLoading.set(false);
        this.mediaPreviewError.set('');
        return;
      }

      const signature = `${this.mode()}:${media.type}:${slug}:${key}`;

      if (signature === this.mediaPreviewSignature) {
        return;
      }

      this.mediaPreviewSignature = signature;

      const requestId = ++this.mediaPreviewRequest;

      this.mediaPreviewUrl.set('');
      this.mediaPreviewLoading.set(true);
      this.mediaPreviewError.set('');

      const getLink = editing
        ? this.getMediaLink(slug, media.type)
        : this.getMediaLinkForView(slug, media.type);

      void getLink
        .then(url => {
          if (
            requestId === this.mediaPreviewRequest &&
            !this.destroyRef.destroyed
          ) {
            this.mediaPreviewUrl.set(url);
          }
        })
        .catch((error: unknown) => {
          console.error('[taon-cms-post] Unable to load media preview', error);

          if (
            requestId === this.mediaPreviewRequest &&
            !this.destroyRef.destroyed
          ) {
            this.mediaPreviewError.set(
              this.t.gettext(
                'Media preview could not be loaded. Please reopen the editor to try again.',
              ),
            );
          }
        })
        .finally(() => {
          if (
            requestId === this.mediaPreviewRequest &&
            !this.destroyRef.destroyed
          ) {
            this.mediaPreviewLoading.set(false);
          }
        });
    });

    // Destroy ngx-editor ONLY when this component is actually destroyed.
    this.destroyRef.onDestroy(() => {
      editorChanges.unsubscribe();
      editor.destroy();

      if (this.contentEditor() === editor) {
        this.contentEditor.set(null);
      }

      this.releaseThumbnailPreview();
    });
  }
  //#endregion

  ngOnDestroy(): void {
    this.mediaUploadAbort?.abort();
    this.childUploadAbort?.abort();
  }

  //#region methods / load related posts
  loadTaxonomy(preserveSelectedTags = false): void {
    this.taxonomyLoad?.unsubscribe();
    const session = this.editorSession;
    const postId = this.currentPost()?.id;
    this.taxonomyLoading.set(true);
    this.taxonomyError.set('');
    this.taxonomyLoad = forkJoin({
      categories: this.categoryApi.allMyEntities$,
      tags: this.tagApi.allMyEntities$,
      tagIds: postId ? this.api.listTagIds(postId) : of([] as number[]),
    })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.taxonomyLoading.set(false)),
      )
      .subscribe({
        next: result => {
          if (session === this.editorSession) {
            this.categories.set(
              result.categories.sort(
                (a, b) =>
                  a.sortOrder - b.sortOrder || a.name.localeCompare(b.name),
              ),
            );
            this.tags.set(result.tags);
            if (!preserveSelectedTags) {
              this.updateDraft('tagIds', result.tagIds);
            }
          }
        },
        error: (error: unknown) => {
          console.error(
            '[taon-cms-post] Unable to load categories and tags',
            error,
          );
          this.taxonomyError.set(
            this.t.gettext(
              'Categories and tags could not be loaded. Please try again.',
            ),
          );
        },
      });
  }

  //#region methods / add tag
  addTag(id: number): void {
    if (!this.draft().tagIds.includes(id)) {
      this.updateDraft('tagIds', [...this.draft().tagIds, id]);
    }
  }
  //#endregion

  //#region methods / remove tag
  removeTag(id: number): void {
    this.updateDraft(
      'tagIds',
      this.draft().tagIds.filter(selected => selected !== id),
    );
  }
  //#endregion

  //#region methods / filter tags
  filterTags(event: Event): void {
    if (event.target instanceof HTMLInputElement) {
      this.tagSearch.set(event.target.value);
    }
  }
  //#endregion

  //#region methods / create taxonomy
  createTaxonomy(taxonomy: 'category' | 'tag'): void {
    if (this.busy() || this.dialogOpen()) {
      return;
    }

    this.dialogOpen.set(true);
    this.taxonomyError.set('');
    const ref = this.dialog.open<
      TaonCmsTaxonomyQuickCreateDialogComponent,
      { taxonomy: 'category' | 'tag' },
      {
        name: string;
        slug: string;
        description: string | null;
        parentCategoryId: number | null;
        sortOrder: number;
      }
    >(TaonCmsTaxonomyQuickCreateDialogComponent, {
      data: { taxonomy },
      width: '560px',
      maxWidth: '95vw',
      disableClose: true,
    });

    ref
      .afterClosed()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(fields => {
        if (!fields) {
          this.dialogOpen.set(false);
          return;
        }

        const request =
          taxonomy === 'category'
            ? this.categoryApi.save(null, fields)
            : this.tagApi.save(null, fields);
        request
          .pipe(
            takeUntilDestroyed(this.destroyRef),
            finalize(() => this.dialogOpen.set(false)),
          )
          .subscribe({
            next: saved => {
              if (taxonomy === 'category') {
                this.updateDraft('categoryId', saved.id);
              } else {
                this.addTag(saved.id);
              }
              this.loadTaxonomy(true);
            },
            error: (error: unknown) => {
              console.error(
                `[taon-cms-post] Unable to create ${taxonomy}`,
                error,
              );
              this.taxonomyError.set(
                taxonomy === 'category'
                  ? this.t.gettext(
                      'The category could not be created. Please try again.',
                    )
                  : this.t.gettext(
                      'The tag could not be created. Please try again.',
                    ),
              );
            },
          });
      });
  }
  //#endregion

  //#region methods / apply default thumbnail
  applyDefaultThumbnail(): void {
    if (!this.editing() || this.busy() || this.dialogOpen()) {
      return;
    }
    this.releaseThumbnailPreview();
    this.stagedThumbnail.set(null);
    this.updateDraft('thumbnailKey', defaultThumbnailKey(this.draft().type));
  }
  //#endregion

  //#region methods / thumbnail selected
  async thumbnailSelected(event: Event): Promise<void> {
    if (!(event.target instanceof HTMLInputElement)) {
      return;
    }
    const input = event.target;
    const file = input.files?.[0];
    input.value = '';
    if (!file || !this.editing() || this.busy() || this.dialogOpen()) {
      return;
    }
    if (!file.type.startsWith('image/')) {
      this.error.set(
        this.t.gettext('Please select an image for the thumbnail.'),
      );
      return;
    }
    if (file.size > TAON_CMS_MAX_UPLOAD_BYTES) {
      this.error.set(this.fileTooLargeMessage(file));
      return;
    }
    this.busy.set(true);
    this.error.set('');
    try {
      await this.storeThumbnail(file, this.editorSession);
    } catch (error: unknown) {
      console.error('[taon-cms-post] Unable to upload thumbnail', error);
      this.error.set(
        this.t.gettext(
          'The thumbnail could not be uploaded. Please try again.',
        ),
      );
    } finally {
      this.busy.set(false);
    }
  }
  //#endregion

  //#region methods / store thumbnail
  private async storeThumbnail(file: File, session: number): Promise<void> {
    if (session !== this.editorSession || this.destroyRef.destroyed) {
      return;
    }
    const previousPreview = this.thumbnailPreviewUrl();
    const previousStaged = this.stagedThumbnail();
    const preview = URL.createObjectURL(file);
    this.stagedThumbnail.set({ key: this.draft().thumbnailKey, url: preview });
    this.thumbnailPreviewUrl.set(preview);
    try {
      const object = await this.api.uploadMedia(file);
      if (session === this.editorSession && !this.destroyRef.destroyed) {
        this.releaseThumbnailPreview();
        this.thumbnailObjectUrl = preview;
        this.stagedThumbnail.set({ key: object.key, url: preview });
        this.updateDraft('thumbnailKey', object.key);
      }
    } catch (error: unknown) {
      if (session === this.editorSession) {
        this.stagedThumbnail.set(previousStaged);
        this.thumbnailPreviewUrl.set(previousPreview);
      }
      throw error;
    } finally {
      if (this.thumbnailObjectUrl !== preview) {
        URL.revokeObjectURL(preview);
      }
    }
  }
  //#endregion

  //#region methods / release thumbnail preview
  private releaseThumbnailPreview(): void {
    if (this.thumbnailObjectUrl) {
      URL.revokeObjectURL(this.thumbnailObjectUrl);
      this.thumbnailObjectUrl = '';
    }
  }
  //#endregion

  //#region methods / select youtube video
  openYoutubeVideoSelector(): void {
    if (!this.editing() || this.busy() || this.dialogOpen()) {
      return;
    }
    this.dialogOpen.set(true);
    const ref = this.dialog.open<
      TaonYoutubeVideoSelectorComponent,
      TaonYoutubeVideoSelectorData,
      TaonCmsYoutubeVideoSearchResult
    >(TaonYoutubeVideoSelectorComponent, {
      data: { selectedVideoId: this.draft().youtubeVideoId },
      width: '760px',
      maxWidth: '95vw',
      disableClose: true,
    });
    ref
      .afterClosed()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(selection => {
        this.dialogOpen.set(false);
        if (selection) {
          void this.applyYoutubeSelection(selection);
        }
      });
  }

  private async applyYoutubeSelection(
    selection: TaonCmsYoutubeVideoSearchResult,
  ): Promise<void> {
    if (!this.editing() || this.destroyRef.destroyed) {
      return;
    }
    this.updateDraft('youtubeVideoId', selection.videoId);
    this.updateDraft('youtubeVideoUrl', youtubeWatchUrl(selection.videoId));
    if (this.mode() === 'add' && !this.draft().title.trim()) {
      this.updateDraft('title', selection.title);
    }
    this.error.set('');
    if (!this.shouldReplaceYoutubeThumbnail()) {
      return;
    }
    const session = this.editorSession;
    this.busy.set(true);
    this.uploading.set(true);
    this.uploadProgress.set(0);
    this.thumbnailError.set('');
    try {
      const thumbnailKey = await this.uploadYoutubeThumbnail(
        selection.videoId,
      );
      if (session === this.editorSession && !this.destroyRef.destroyed) {
        this.updateDraft('thumbnailKey', thumbnailKey);
      } else {
        try {
          await this.api.deleteUnattachedMedia(thumbnailKey);
        } catch (cleanupError: unknown) {
          console.error(
            '[taon-cms-post] Unable to clean up stale YouTube thumbnail',
            thumbnailKey,
            cleanupError,
          );
        }
      }
    } catch (error: unknown) {
      console.error(
        '[taon-cms-post] Unable to download or upload YouTube thumbnail',
        selection.videoId,
        error,
      );
      if (session === this.editorSession && !this.destroyRef.destroyed) {
        this.thumbnailError.set(
          this.t.gettext(
            'The YouTube video was selected, but its thumbnail could not be saved.',
          ),
        );
      }
    } finally {
      this.busy.set(false);
      this.uploading.set(false);
      this.uploadProgress.set(0);
    }
  }

  private shouldReplaceYoutubeThumbnail(): boolean {
    const key = this.draft().thumbnailKey;
    return !key || key.startsWith('cms-placeholder:');
  }

  private async uploadYoutubeThumbnail(videoId: string): Promise<string> {
    const thumbnail = await this.api.getYoutubeThumbnail(videoId);
    const bytes = Uint8Array.from(
      atob(thumbnail.base64),
      character => character.charCodeAt(0),
    );
    const extension =
      thumbnail.contentType === 'image/webp'
        ? 'webp'
        : thumbnail.contentType === 'image/png'
          ? 'png'
          : 'jpg';
    const uploaded = await this.api.uploadMedia(
      new File([bytes], `youtube-${videoId}.${extension}`, {
        type: thumbnail.contentType,
      }),
      percentage => this.uploadProgress.set(percentage),
    );
    return uploaded.key;
  }
  //#endregion

  //#region methods / youtube playlist import
  updatePlaylistId(event: Event): void {
    if (event.target instanceof HTMLInputElement) {
      this.playlistId.set(event.target.value);
      this.playlistImportError.set('');
      this.playlistImportWarning.set('');
      this.playlistImportStatus.set('');
    }
  }

  async getChildrenFromYoutubePlaylist(): Promise<void> {
    const parent = this.currentPost();
    const playlistId = parseYoutubePlaylistId(this.playlistId());
    if (
      !parent ||
      parent.type !== TaonCmsContentType.YoutubeVideo ||
      this.busy() ||
      this.dialogOpen()
    ) {
      return;
    }
    const session = this.editorSession;
    if (!playlistId) {
      this.playlistImportError.set(
        this.t.gettext('Enter a valid YouTube playlist ID or URL.'),
      );
      return;
    }
    this.playlistImportLoading.set(true);
    this.playlistImportProgress.set(0);
    this.playlistImportStatus.set('');
    this.playlistImportWarning.set('');
    this.playlistImportError.set('');
    this.busy.set(true);
    try {
      const playlist = await this.api.getYoutubePlaylist(playlistId);
      if (session !== this.editorSession || this.destroyRef.destroyed) {
        return;
      }
      if (!playlist.videos.length) {
        this.playlistImportError.set(
          this.t.gettext(
            'The playlist is empty or no videos are accessible.',
          ),
        );
        return;
      }
      if (!playlist.complete && playlist.warning) {
        this.playlistImportWarning.set(playlist.warning);
      }
      const relatedPosts = await firstValueFrom(
        this.api.listRelatedPosts(parent.id),
      );
      if (session !== this.editorSession || this.destroyRef.destroyed) {
        return;
      }
      this.relatedPosts.set(relatedPosts);
      const existingIds = new Set(
        relatedPosts
          .filter(
            post =>
              post.type === TaonCmsContentType.YoutubeVideo &&
              !!post.youtubeVideoId,
          )
          .map(post => post.youtubeVideoId!),
      );
      let created = 0;
      let skipped = 0;
      let failed = 0;
      for (let index = 0; index < playlist.videos.length; index += 1) {
        if (session !== this.editorSession || this.destroyRef.destroyed) {
          return;
        }
        const video = playlist.videos[index];
        if (existingIds.has(video.videoId)) {
          skipped += 1;
          this.playlistImportProgress.set(
            Math.round(((index + 1) / playlist.videos.length) * 100),
          );
          continue;
        }
        let thumbnailKey = defaultThumbnailKey(TaonCmsContentType.YoutubeVideo);
        let thumbnailFailed = false;
        try {
          thumbnailKey = await this.uploadYoutubeThumbnail(video.videoId);
          if (session !== this.editorSession || this.destroyRef.destroyed) {
            await this.api.deleteUnattachedMedia(thumbnailKey);
            return;
          }
        } catch (error: unknown) {
          console.error(
            '[taon-cms-post] Unable to download or upload playlist thumbnail',
            video.videoId,
            error,
          );
          if (session !== this.editorSession || this.destroyRef.destroyed) {
            return;
          }
          thumbnailFailed = true;
          if (!this.playlistImportWarning()) {
            this.playlistImportWarning.set(
              this.t.gettext(
                'One or more YouTube thumbnails could not be saved; those posts will use the fallback thumbnail.',
              ),
            );
          }
        }
        if (session !== this.editorSession || this.destroyRef.destroyed) {
          return;
        }
        try {
          const result = await this.api.createRelatedYoutubeChild(parent.id, {
            title: video.title,
            youtubeVideoId: video.videoId,
            youtubeVideoUrl: youtubeWatchUrl(video.videoId),
            thumbnailKey,
          });
          if (session !== this.editorSession || this.destroyRef.destroyed) {
            return;
          }
          this.recordYoutubeChildSuccess(result.child, result.parentVersion);
          if (result.created) {
            created += 1;
            existingIds.add(video.videoId);
          } else {
            skipped += 1;
            if (!thumbnailFailed) {
              try {
                await this.api.deleteUnattachedMedia(thumbnailKey);
              } catch (cleanupError: unknown) {
                console.error(
                  '[taon-cms-post] Unable to clean up duplicate YouTube thumbnail',
                  thumbnailKey,
                  cleanupError,
                );
              }
            }
          }
        } catch (error: unknown) {
          console.error(
            '[taon-cms-post] Unable to create YouTube playlist child',
            video.videoId,
            error,
          );
          failed += 1;
          if (!thumbnailFailed) {
            try {
              await this.api.deleteUnattachedMedia(thumbnailKey);
            } catch (cleanupError: unknown) {
              console.error(
                '[taon-cms-post] Unable to clean up YouTube thumbnail',
                thumbnailKey,
                cleanupError,
              );
            }
          }
        } finally {
          if (session === this.editorSession && !this.destroyRef.destroyed) {
            this.playlistImportProgress.set(
              Math.round(((index + 1) / playlist.videos.length) * 100),
            );
          }
        }
      }
      const summary = this.t.gettext(
        'Playlist import finished: [[ created ]] children created, [[ skipped ]] skipped.',
        { created, skipped },
      );
      this.playlistImportStatus.set(
        failed
          ? `${summary} ${this.t.gettext('[[ count ]] videos could not be imported.', { count: failed })}`
          : summary,
      );
      if (failed && !this.playlistImportWarning()) {
        this.playlistImportWarning.set(
          this.t.gettext(
            'Some thumbnails or child posts could not be saved. You can retry the import safely.',
          ),
        );
      }
    } catch (error: unknown) {
      console.error(
        '[taon-cms-post] Unable to retrieve YouTube playlist',
        playlistId,
        error,
      );
      this.playlistImportError.set(
        this.t.gettext(
          'The playlist could not be retrieved. It may be private, inaccessible, or temporarily unavailable.',
        ),
      );
    } finally {
      this.busy.set(false);
      this.playlistImportLoading.set(false);
      if (session === this.editorSession && !this.destroyRef.destroyed) {
        this.loadRelatedPosts();
      }
    }
  }

  private recordYoutubeChildSuccess(
    child: TaonCmsContentEntity,
    parentVersion: number,
  ): void {
    this.relatedPosts.update(posts =>
      posts.some(post => post.id === child.id) ? posts : [...posts, child],
    );
    this.currentPost.update(post =>
      post
        ? ({
            ...post,
            version: parentVersion,
            relatedPosts: this.relatedPosts(),
          } as TaonCmsContentEntity)
        : post,
    );
  }
  //#endregion

  //#region methods / load related posts
  loadRelatedPosts(): void {
    if (this.busy() || this.relatedPostsLoading()) {
      return;
    }
    const post = this.requirePost();
    if (!post) {
      return;
    }
    this.relatedPostsLoading.set(true);
    this.relatedPostsError.set('');
    this.relatedPostsLoad = this.api
      .listRelatedPosts(post.id)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.relatedPostsLoading.set(false)),
      )
      .subscribe({
        next: posts => this.relatedPosts.set(posts),
        error: (error: unknown) => {
          console.error('[taon-cms-post] Unable to load related posts', error);
          this.relatedPostsError.set(
            this.t.gettext(
              'Related posts could not be loaded. Please try again.',
            ),
          );
        },
      });
  }
  //#endregion
  //#endregion

  //#region methods / load parent post
  private loadParentPost(post: TaonCmsContentEntity | null): void {
    const request = ++this.parentPostRequest;
    this.parentPost.set(null);
    this.parentPostError.set('');
    if (!post) {
      this.parentPostLoading.set(false);
      return;
    }
    this.parentPostLoading.set(true);
    void this.api
      .getParentPost(post.id)
      .then(parent => {
        if (request === this.parentPostRequest) {
          this.parentPost.set(parent);
        }
      })
      .catch((error: unknown) => {
        console.error('[taon-cms-post] Unable to load parent post', error);
        if (request === this.parentPostRequest) {
          this.parentPostError.set(
            this.t.gettext(
              'The parent post could not be loaded. Please retry.',
            ),
          );
        }
      })
      .finally(() => {
        if (request === this.parentPostRequest) {
          this.parentPostLoading.set(false);
        }
      });
  }
  //#endregion

  //#region methods / load visibility configuration
  private loadVisibilityConfiguration(post: TaonCmsContentEntity | null): void {
    const request = ++this.visibilityRequest;
    this.visibilitySource.set(null);
    this.visibilityError.set(false);
    if (!post) {
      this.visibilityLoading.set(false);
      return;
    }
    this.visibilityLoading.set(true);
    void this.api
      .getVisibilityConfiguration(post.id)
      .then(configuration => {
        if (request === this.visibilityRequest) {
          this.visibilitySource.set(configuration.source);
        }
      })
      .catch((error: unknown) => {
        console.error(
          '[taon-cms-post] Unable to load visibility inheritance',
          error,
        );
        if (request === this.visibilityRequest) {
          this.visibilityError.set(true);
          this.error.set(
            this.t.gettext('The post visibility could not be verified.'),
          );
        }
      })
      .finally(() => {
        if (request === this.visibilityRequest) {
          this.visibilityLoading.set(false);
        }
      });
  }
  //#endregion

  //#region methods / load post version links
  loadPostVersionLinks(post: TaonCmsContentEntity | null): void {
    const request = ++this.postVersionLinksRequest;
    this.postVersionLinks.set({
      publicVersionPost: null,
      privateVersionPost: null,
    });
    this.postVersionLinksError.set('');
    if (!post) {
      this.postVersionLinksLoading.set(false);
      return;
    }
    this.postVersionLinksLoading.set(true);
    void this.api
      .getPostVersions(post.id)
      .then(links => {
        if (request === this.postVersionLinksRequest) {
          this.postVersionLinks.set(links);
        }
      })
      .catch((error: unknown) => {
        console.error('[taon-cms-post] Unable to load post versions', error);
        if (request === this.postVersionLinksRequest) {
          this.postVersionLinksError.set(
            this.t.gettext(
              'Post version links could not be loaded. Please retry.',
            ),
          );
        }
      })
      .finally(() => {
        if (request === this.postVersionLinksRequest) {
          this.postVersionLinksLoading.set(false);
        }
      });
  }
  //#endregion

  //#region methods / request post editor
  requestPostEditor(event: Event, post: TaonCmsContentEntity): void {
    event.preventDefault();
    this.editPostRequested.emit(post);
  }
  //#endregion

  //#region methods / remove parent post
  removeParentPost(): void {
    const post = this.currentPost();
    const parent = this.parentPost();
    if (
      !this.editing() ||
      !post ||
      !parent ||
      this.busy() ||
      this.dialogOpen()
    ) {
      return;
    }
    this.busy.set(true);
    this.error.set('');
    this.api
      .deleteRelatedPost(parent.id, post.id, parent.version)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.busy.set(false)),
      )
      .subscribe({
        next: () => {
          this.parentPost.set(null);
          this.loadPermissions();
        },
        error: (error: unknown) => {
          console.error('[taon-cms-post] Unable to remove parent post', error);
          this.error.set(
            this.t.gettext(
              'The parent post could not be removed. Please try again.',
            ),
          );
        },
      });
  }
  //#endregion

  //#region methods / add related post
  addRelatedPost(): void {
    if (
      !this.editing() ||
      this.busy() ||
      this.dialogOpen() ||
      this.relatedPostsLoading() ||
      this.relatedPostsError()
    ) {
      return;
    }
    this.dialogOpen.set(true);
    const ref = this.dialog.open<
      TaonRelatedPostChooserComponent,
      TaonRelatedPostChooserData,
      TaonCmsContentEntity
    >(TaonRelatedPostChooserComponent, {
      data: {
        postId: this.currentPost()?.id,
        excludedIds: this.relatedPosts().map(post => post.id),
      },
      width: '560px',
      maxWidth: '95vw',
      disableClose: true,
    });
    ref
      .afterClosed()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(post => {
        this.dialogOpen.set(false);
        if (
          post &&
          post.id !== this.currentPost()?.id &&
          !this.relatedPosts().some(related => related.id === post.id)
        ) {
          this.relatedPosts.update(posts => [...posts, post]);
        }
      });
  }
  //#endregion

  //#region methods / add as child of
  addAsChildOf(): void {
    const post = this.currentPost();
    if (
      !this.editing() ||
      !post ||
      this.busy() ||
      this.dialogOpen() ||
      this.relatedPostsLoading()
    ) {
      return;
    }

    this.dialogOpen.set(true);
    const ref = this.dialog.open<
      TaonRelatedPostChooserComponent,
      TaonRelatedPostChooserData,
      TaonCmsContentEntity
    >(TaonRelatedPostChooserComponent, {
      data: { postId: post.id, excludedIds: [] },
      width: '560px',
      maxWidth: '95vw',
      disableClose: true,
    });
    ref
      .afterClosed()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(parent => {
        this.dialogOpen.set(false);
        if (!parent || !this.currentPost()) {
          return;
        }

        this.busy.set(true);
        this.error.set('');
        this.api
          .addRelatedPost(parent.id, post.id, parent.version)
          .pipe(
            switchMap(() =>
              forkJoin({
                post: from(this.api.getById(post.id)),
                parent: from(this.api.getById(parent.id)),
              }),
            ),
            takeUntilDestroyed(this.destroyRef),
            finalize(() => this.busy.set(false)),
          )
          .subscribe({
            next: refreshed => {
              this.currentPost.set(refreshed.post);
              this.parentPost.set(refreshed.parent);
              this.permissionsLoad?.unsubscribe();
              this.permissionsLoading.set(false);
              this.loadPermissions();
            },
            error: (error: unknown) => {
              console.error(
                '[taon-cms-post] Unable to make post a child',
                error,
              );
              this.error.set(
                this.t.gettext(
                  'The parent post could not be changed. Please try again.',
                ),
              );
            },
          });
      });
  }
  //#endregion

  //#region methods / remove related post
  reorderRelatedPosts(event: CdkDragDrop<TaonCmsContentEntity[]>): void {
    if (
      !this.editing() ||
      this.busy() ||
      this.dialogOpen() ||
      this.relatedPostsLoading() ||
      this.relatedPostsError() ||
      event.previousContainer !== event.container
    ) {
      return;
    }
    this.relatedPosts.update(posts => {
      const reordered = [...posts];
      moveItemInArray(reordered, event.previousIndex, event.currentIndex);
      return reordered;
    });
  }

  removeRelatedPost(id: number): void {
    if (
      !this.editing() ||
      this.busy() ||
      this.dialogOpen() ||
      this.relatedPostsLoading() ||
      this.relatedPostsError()
    ) {
      return;
    }
    this.relatedPosts.update(posts => posts.filter(post => post.id !== id));
  }
  //#endregion

  //#region methods / select version post
  selectVersionPost(kind: TaonCmsPostVersionKind): void {
    const post = this.currentPost();
    const canEdit =
      kind === 'public'
        ? this.canEditPublicVersion()
        : this.canEditPrivateVersion();
    if (
      !this.editing() ||
      !post ||
      !canEdit ||
      this.busy() ||
      this.dialogOpen()
    ) {
      return;
    }
    this.dialogOpen.set(true);
    const isPublicVersion = kind === 'public';
    const ref = this.dialog.open<
      TaonRelatedPostChooserComponent,
      TaonRelatedPostChooserData,
      TaonCmsContentEntity
    >(TaonRelatedPostChooserComponent, {
      data: {
        postId: post.id,
        excludedIds: [],
        eligibleStatuses: isPublicVersion
          ? ['published']
          : ['draft', 'archived'],
        dialogTitle: isPublicVersion
          ? this.t.gettext('Select the public version post')
          : this.t.gettext('Select the private version post'),
        confirmLabel: this.t.gettext('Link post version'),
        selectionLabel: this.t.gettext('Post version'),
        selectionError: this.t.gettext('Select an eligible post version.'),
      },
      width: '560px',
      maxWidth: '95vw',
      disableClose: true,
    });
    ref
      .afterClosed()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(versionPost => {
        this.dialogOpen.set(false);
        const currentPost = this.currentPost();
        if (!versionPost || !currentPost) {
          return;
        }
        this.busy.set(true);
        this.error.set('');
        this.api
          .linkVersionPost(
            currentPost.id,
            versionPost.id,
            kind,
            currentPost.version,
          )
          .pipe(
            takeUntilDestroyed(this.destroyRef),
            finalize(() => this.busy.set(false)),
          )
          .subscribe({
            next: updatedPost => {
              this.currentPost.set(updatedPost);
              this.loadPostVersionLinks(updatedPost);
            },
            error: (error: unknown) => {
              console.error(
                '[taon-cms-post] Unable to link post version',
                error,
              );
              this.error.set(
                this.t.gettext(
                  'The post version could not be linked. Reload the post and try again.',
                ),
              );
            },
          });
      });
  }
  //#endregion

  //#region methods / remove version post
  removeVersionPost(kind: TaonCmsPostVersionKind): void {
    const post = this.currentPost();
    const canEdit =
      kind === 'public'
        ? this.canEditPublicVersion()
        : this.canEditPrivateVersion();
    if (
      !this.editing() ||
      !post ||
      !canEdit ||
      this.busy() ||
      this.dialogOpen()
    ) {
      return;
    }
    this.busy.set(true);
    this.error.set('');
    this.api
      .removeVersionPost(post.id, kind, post.version)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.busy.set(false)),
      )
      .subscribe({
        next: updatedPost => {
          this.currentPost.set(updatedPost);
          this.loadPostVersionLinks(updatedPost);
        },
        error: (error: unknown) => {
          console.error('[taon-cms-post] Unable to remove post version', error);
          this.error.set(
            this.t.gettext(
              'The post version could not be removed. Reload the post and try again.',
            ),
          );
        },
      });
  }
  //#endregion

  //#region methods / application hooks
  loadApplicationHooks(): void {
    if (this.applicationHooksLoading()) {
      return;
    }
    this.applicationHooksLoading.set(true);
    this.applicationHooksError.set('');
    this.applicationHooksLoad = this.api
      .listApplicationHooks()
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.applicationHooksLoading.set(false)),
      )
      .subscribe({
        next: hooks => {
          this.applicationHooks.set(hooks);
          this.setApplicationHookSelection(this.currentPost(), hooks);
        },
        error: (error: unknown) => {
          console.error(
            '[taon-cms-post] Unable to load application hooks',
            error,
          );
          this.applicationHooksError.set(
            this.t.gettext(
              'Application hooks could not be loaded. Please try again.',
            ),
          );
        },
      });
  }

  //#region methods / set use as application hook
  setUseAsApplicationHook(enabled: boolean): void {
    this.useAsApplicationHook.set(enabled);
  }
  //#endregion

  //#region methods / application hook in use by another post
  applicationHookInUseByAnotherPost(
    applicationHook: TaonCmsApplicationHookEntity,
  ): boolean {
    return (
      applicationHook.contentId !== null &&
      applicationHook.contentId !== this.currentPost()?.id
    );
  }
  //#endregion

  //#region methods / application hook label
  applicationHookLabel(hook: TaonCmsApplicationHook): string {
    return hook.split('-').join('_').toUpperCase();
  }
  //#endregion
  //#endregion

  //#region methods / load permissions
  loadPermissions(): void {
    if (this.permissionsLoading()) {
      return;
    }
    const post = this.requirePost();
    if (!post) {
      return;
    }
    this.permissionsLoading.set(true);
    this.permissionsError.set('');
    this.permissionsLoad = this.api
      .getPermissionConfiguration(post.id)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.permissionsLoading.set(false)),
      )
      .subscribe({
        next: configuration => {
          this.permissions.set(configuration.permissions);
          this.permissionSource.set(configuration.source);
        },
        error: (error: unknown) => {
          console.error('[taon-cms-post] Unable to load permissions', error);
          this.permissionsError.set(
            this.t.gettext(
              'Permissions could not be loaded. Please try again.',
            ),
          );
        },
      });
  }
  //#endregion

  //#region methods / add permission
  addPermission(): void {
    if (
      !this.editing() ||
      this.busy() ||
      this.dialogOpen() ||
      this.permissionSource() ||
      this.permissionsLoading() ||
      this.permissionsError()
    ) {
      return;
    }
    const permissionId = this.selectedPermissionId();
    const permission = this.availablePermissions().find(
      item => item.id === permissionId,
    );
    if (permission) {
      this.permissions.update(permissions => [...permissions, permission]);
      this.selectedPermissionId.set(null);
    }
  }
  //#endregion

  //#region methods / remove permission
  removePermission(id: number): void {
    if (
      !this.editing() ||
      this.busy() ||
      this.dialogOpen() ||
      this.permissionSource() ||
      this.permissionsLoading() ||
      this.permissionsError()
    ) {
      return;
    }
    this.permissions.update(items =>
      items.filter(permission => permission.id !== id),
    );
  }
  //#endregion

  //#region methods / load permission options
  loadPermissionOptions(): void {
    if (
      this.permissionOptionsLoading() ||
      this.permissionOptions().length > 0
    ) {
      return;
    }
    this.permissionOptionsLoading.set(true);
    this.permissionOptionsError.set('');
    this.permissionApi.allMyEntities$
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.permissionOptionsLoading.set(false)),
      )
      .subscribe({
        next: permissions => this.permissionOptions.set(permissions),
        error: (error: unknown) => {
          console.error(
            '[taon-cms-post] Unable to load permission options',
            error,
          );
          this.permissionOptionsError.set(
            this.t.gettext(
              'Available permissions could not be loaded. Please try again.',
            ),
          );
        },
      });
  }
  //#endregion

  protected canRunTableCommand(command: Command): boolean {
    const editor = this.contentEditor();

    return (
      !!editor &&
      !this.busy() &&
      !this.dialogOpen() &&
      command(editor.view.state)
    );
  }

  protected runTableCommand(event: MouseEvent, command: Command): void {
    event.preventDefault();

    const editor = this.contentEditor();

    if (!editor || this.busy() || this.dialogOpen()) {
      return;
    }

    const view = editor.view;

    command(view.state, transaction => view.dispatch(transaction), view);

    view.focus();
  }

  //#region methods / update draft
  updateRawContent(event: Event): void {
    if (event.target instanceof HTMLTextAreaElement) {
      this.updateDraft('body', event.target.value);
    }
  }

  //#region methods / set content tab
  setContentTab(index: number): void {
    const editor = this.contentEditor();
    if (editor && this.contentTab() === 0 && index !== 0) {
      this.updateDraft('body', toHTML(editor.view.state.doc, editor.schema));
    }
    if (editor && index === 0) {
      this.loadingEditorContent = true;
      try {
        editor.setContent(this.draft().body);
      } finally {
        this.loadingEditorContent = false;
      }
    }
    this.contentTab.set(index);
  }
  //#endregion

  //#region methods / insert variable
  insertVariable(variable: TaonCmsTemplateVariable): void {
    if (!this.editing() || this.busy() || this.dialogOpen()) {
      return;
    }
    const text = `{{${variable}}}`;
    if (this.contentTab() === 1) {
      const textarea = this.rawContent()?.nativeElement;
      if (textarea) {
        textarea.setRangeText(
          text,
          textarea.selectionStart,
          textarea.selectionEnd,
          'end',
        );
        this.updateDraft('body', textarea.value);
        textarea.focus();
      }
    } else if (this.contentTab() === 0) {
      const editor = this.contentEditor();
      editor?.commands.insertText(text).exec();
      editor?.view.focus();
    }
  }
  //#endregion

  //#region methods / update draft
  updateDraft<K extends keyof TaonCmsPostDraft>(
    field: K,
    value: TaonCmsPostDraft[K],
  ): void {
    if (
      field === 'type' &&
      value === TaonCmsContentType.JsonTable &&
      this.draft().type !== TaonCmsContentType.JsonTable
    ) {
      let tableData: TaonSpreadsheetData = {
        version: 1,
        columns: [],
        rows: [],
      };
      if (this.draft().body.trim()) {
        try {
          tableData = parseSpreadsheetDocument(this.draft().body);
        } catch {
          if (
            !globalThis.confirm(
              'Changing the post to a JSON Table will replace its current body. Continue?',
            )
          ) {
            return;
          }
        }
      }
      this.jsonTableData.set(tableData);
      this.jsonTableValidationError.set('');
      this.draft.update(draft => ({
        ...draft,
        type: value,
        body: JSON.stringify(tableData),
      }));
      return;
    }
    if (field === 'title' && this.mode() === 'add') {
      const title = String(value);
      this.draft.update(draft => ({
        ...draft,
        title,
        slug: _.kebabCase(title),
      }));
      return;
    }
    this.draft.update(draft => ({ ...draft, [field]: value }));
  }
  //#endregion
  //#endregion

  //#region methods / related child title prefix
  updateChildTitlePrefix(event: Event): void {
    if (event.target instanceof HTMLInputElement) {
      this.childTitlePrefixEdited = true;
      this.childTitlePrefix.set(event.target.value);
    }
  }
  //#endregion

  //#region methods / related child files selected
  relatedChildFilesSelected(event: Event): void {
    if (!(event.target instanceof HTMLInputElement)) {
      this.childBatchError.set(
        this.t.gettext('Unable to read the selected files.'),
      );
      return;
    }
    const input = event.target;
    const files = Array.from(input.files ?? []);
    input.value = '';
    if (!this.currentPost() || this.busy() || !files.length) {
      return;
    }
    const oversized = files.filter(
      file => file.size > TAON_CMS_MAX_UPLOAD_BYTES,
    );
    this.childBatchError.set(
      oversized.map(file => this.fileTooLargeMessage(file)).join(' '),
    );
    this.childFiles.update(selected => [
      ...selected,
      ...files
        .filter(file => file.size <= TAON_CMS_MAX_UPLOAD_BYTES)
        .map(file => ({
        id: ++this.childFileSequence,
        file,
        status: 'pending' as const,
        progress: 0,
        error: '',
      })),
    ]);
  }
  //#endregion

  //#region methods / remove related child file
  removeRelatedChildFile(id: number): void {
    if (this.busy()) {
      return;
    }
    this.childFiles.update(files => files.filter(file => file.id !== id));
  }
  //#endregion

  //#region methods / upload and create related children
  async uploadAndCreateChildren(): Promise<void> {
    const parent = this.currentPost();
    const titlePrefix = this.childTitlePrefix().trim();
    if (
      !parent ||
      !titlePrefix ||
      this.busy() ||
      !this.childFiles().some(file => file.status !== 'success')
    ) {
      return;
    }
    const pendingFiles = this.childFiles()
      .map((file, index) => ({ file, index }))
      .filter(({ file }) => file.status !== 'success');
    const abort = new AbortController();
    this.childUploadAbort = abort;
    this.childUploadRunning.set(true);
    this.busy.set(true);
    this.childBatchError.set('');
    try {
      for (const { file: selectedFile, index } of pendingFiles) {
        if (abort.signal.aborted) {
          break;
        }
        const expectedTitle = this.childTitlePreviews()[index];
        this.updateRelatedChildFile(selectedFile.id, {
          status: 'processing',
          progress: selectedFile.uploads ? 75 : 0,
          error: '',
        });
        const type = this.relatedChildFileType(selectedFile.file);
        let body: string | null = null;
        try {
          if (type === TaonCmsContentType.Normal) {
            body = await extractDocumentHtml(selectedFile.file);
            this.updateRelatedChildFile(selectedFile.id, { progress: 10 });
          }
          let uploads = this.childFiles().find(
            file => file.id === selectedFile.id,
          )?.uploads;
          if (!uploads?.source) {
            abort.signal.throwIfAborted();
            const source = await this.api.uploadMedia(
              selectedFile.file,
              percentage =>
                this.updateRelatedChildFile(selectedFile.id, {
                  progress:
                    type === TaonCmsContentType.Video
                      ? Math.round(percentage * 0.65)
                      : Math.round(percentage * 0.8),
                }),
              abort.signal,
            );
            uploads = { ...uploads, source };
            this.updateRelatedChildFile(selectedFile.id, { uploads });
          }
          if (type === TaonCmsContentType.Video && !uploads.thumbnail) {
            const thumbnailBlob = await generateVideoThumbnail(
              selectedFile.file,
            );
            const extension =
              thumbnailBlob.type === 'image/webp' ? 'webp' : 'png';
            abort.signal.throwIfAborted();
            const thumbnail = await this.api.uploadMedia(
              new File([thumbnailBlob], `thumbnail.${extension}`, {
                type: thumbnailBlob.type,
              }),
              percentage =>
                this.updateRelatedChildFile(selectedFile.id, {
                  progress: 65 + Math.round(percentage * 0.25),
                }),
              abort.signal,
            );
            uploads = { ...uploads, thumbnail };
            this.updateRelatedChildFile(selectedFile.id, { uploads });
          }
          this.updateRelatedChildFile(selectedFile.id, { progress: 95 });
          const thumbnailKey =
            type === TaonCmsContentType.Video
              ? uploads.thumbnail?.key
              : type === TaonCmsContentType.Audio
                ? defaultThumbnailKey(TaonCmsContentType.Audio)
                : defaultThumbnailKey(TaonCmsContentType.Normal);
          if (!thumbnailKey) {
            throw new Error('The video thumbnail could not be uploaded.');
          }
          const sourceUpload = uploads.source;
          if (!sourceUpload) {
            throw new Error('The uploaded source file is unavailable.');
          }
          // Cancellation is honoured only before the child post is created.
          abort.signal.throwIfAborted();
          const result = await this.api.createRelatedChild(parent.id, {
            titlePrefix,
            expectedTitle,
            fileName: selectedFile.file.name,
            mimeType: selectedFile.file.type,
            sourceKey: sourceUpload.key,
            type,
            body,
            videoKey:
              type === TaonCmsContentType.Video ? sourceUpload.key : null,
            audioKey:
              type === TaonCmsContentType.Audio ? sourceUpload.key : null,
            attachmentKey:
              type === TaonCmsContentType.Attachment ? sourceUpload.key : null,
            thumbnailKey,
          });
          this.recordRelatedChildSuccess(
            selectedFile.id,
            result.child,
            result.parentVersion,
          );
          if (type === TaonCmsContentType.Normal) {
            const cleanupErrors = await this.cleanupRelatedChildUploads(
              selectedFile.id,
              uploads,
              [sourceUpload],
            );
            if (cleanupErrors.length) {
              this.updateRelatedChildFile(selectedFile.id, {
                error: cleanupErrors.join(' '),
              });
            }
          }
        } catch (error: unknown) {
          console.error(
            '[taon-cms-post] Unable to create related child from file',
            selectedFile.file.name,
            error,
          );
          let relatedPosts: TaonCmsContentEntity[] | null = null;
          try {
            relatedPosts = await firstValueFrom(
              this.api.listRelatedPosts(parent.id),
            );
            this.relatedPosts.set(relatedPosts);
          } catch (refreshError: unknown) {
            console.error(
              '[taon-cms-post] Unable to verify related child creation',
              refreshError,
            );
          }
          const uploads = this.childFiles().find(
            file => file.id === selectedFile.id,
          )?.uploads;
          const existingChild = relatedPosts?.find(
            post =>
              post.title === expectedTitle &&
              this.relatedChildMatchesFile(post, type, body, uploads),
          );
          if (existingChild) {
            this.recordRelatedChildSuccess(
              selectedFile.id,
              existingChild,
              this.currentPost()?.version ?? parent.version,
            );
            if (type === TaonCmsContentType.Normal && uploads?.source) {
              const cleanupErrors = await this.cleanupRelatedChildUploads(
                selectedFile.id,
                uploads,
                [uploads.source],
              );
              if (cleanupErrors.length) {
                this.updateRelatedChildFile(selectedFile.id, {
                  error: cleanupErrors.join(' '),
                });
              }
            }
            continue;
          }
          const cleanupErrors = uploads
            ? relatedPosts
              ? await this.cleanupRelatedChildUploads(selectedFile.id, uploads)
              : []
            : [];
          const reason = abort.signal.aborted
            ? this.t.gettext('Upload cancelled. No child post was created.')
            : (error as any)?.body?.json?.message ||
              (error instanceof Error ? error.message : String(error));
          const verificationError = relatedPosts
            ? ''
            : `${this.t.gettext(
                'The creation result could not be verified; retrying will not duplicate an existing child.',
              )} `;
          this.updateRelatedChildFile(selectedFile.id, {
            status: 'error',
            error:
              `${verificationError}${reason}` +
              (cleanupErrors.length ? ` ${cleanupErrors.join(' ')}` : ''),
          });
          break;
        }
      }
    } finally {
      if (this.childUploadAbort === abort) {
        this.childUploadAbort = null;
      }
      this.childUploadRunning.set(false);
      this.busy.set(false);
      this.loadRelatedPosts();
    }
  }
  //#endregion

  //#region methods / related child file type
  private relatedChildFileType(file: File): TaonCmsContentType {
    const extension = file.name.split('.').pop()?.toLowerCase() ?? '';
    if (['doc', 'docx', 'rtf', 'txt'].includes(extension)) {
      return TaonCmsContentType.Normal;
    }
    if (
      file.type.startsWith('video/') ||
      [
        '3gp',
        'avi',
        'm4v',
        'mkv',
        'mov',
        'mp4',
        'mpeg',
        'mpg',
        'ogv',
        'webm',
      ].includes(extension)
    ) {
      return TaonCmsContentType.Video;
    }
    if (
      file.type.startsWith('audio/') ||
      [
        'aac',
        'flac',
        'm4a',
        'mp3',
        'oga',
        'ogg',
        'opus',
        'wav',
        'weba',
        'wma',
      ].includes(extension)
    ) {
      return TaonCmsContentType.Audio;
    }
    return TaonCmsContentType.Attachment;
  }
  //#endregion

  //#region methods / related child matches file
  private relatedChildMatchesFile(
    post: TaonCmsContentEntity,
    type: TaonCmsContentType,
    body: string | null,
    uploads?: RelatedChildFileSelection['uploads'],
  ): boolean {
    const thumbnailKey =
      type === TaonCmsContentType.Video
        ? uploads?.thumbnail?.key
        : type === TaonCmsContentType.Audio
          ? defaultThumbnailKey(TaonCmsContentType.Audio)
          : defaultThumbnailKey(TaonCmsContentType.Normal);
    return (
      post.type === type &&
      post.body === body &&
      post.videoKey ===
        (type === TaonCmsContentType.Video ? uploads?.source?.key : null) &&
      post.audioKey ===
        (type === TaonCmsContentType.Audio ? uploads?.source?.key : null) &&
      post.attachmentKey ===
        (type === TaonCmsContentType.Attachment
          ? uploads?.source?.key
          : null) &&
      post.thumbnailKey === thumbnailKey
    );
  }
  //#endregion

  //#region methods / record related child success
  private recordRelatedChildSuccess(
    fileId: number,
    child: TaonCmsContentEntity,
    parentVersion: number,
  ): void {
    this.relatedPosts.update(posts =>
      posts.some(post => post.id === child.id) ? posts : [...posts, child],
    );
    this.currentPost.update(post =>
      post
        ? ({
            ...post,
            version: parentVersion,
            relatedPosts: this.relatedPosts(),
          } as TaonCmsContentEntity)
        : post,
    );
    this.updateRelatedChildFile(fileId, {
      status: 'success',
      progress: 100,
      createdTitle: child.title,
      error: '',
      uploads: undefined,
    });
  }
  //#endregion

  //#region methods / cleanup related child uploads
  private async cleanupRelatedChildUploads(
    fileId: number,
    uploads: NonNullable<RelatedChildFileSelection['uploads']>,
    only?: TaonStorageObject[],
  ): Promise<string[]> {
    const objects =
      only ??
      [uploads.thumbnail, uploads.source].filter(
        (object): object is TaonStorageObject => !!object,
      );
    const remaining = new Set<string>();
    const errors: string[] = [];
    for (const object of objects) {
      try {
        if (!(await this.api.deleteUnattachedMedia(object.key))) {
          remaining.add(object.key);
          errors.push(
            this.t.gettext(
              'An uploaded file is still linked to a post and was not deleted.',
            ),
          );
        }
      } catch (error: unknown) {
        console.error(
          '[taon-cms-post] Unable to clean up uploaded media',
          object.key,
          error,
        );
        remaining.add(object.key);
        errors.push(
          this.t.gettext('An uploaded file could not be cleaned up.'),
        );
      }
    }
    const retained = {
      ...(uploads.source && remaining.has(uploads.source.key)
        ? { source: uploads.source }
        : {}),
      ...(uploads.thumbnail && remaining.has(uploads.thumbnail.key)
        ? { thumbnail: uploads.thumbnail }
        : {}),
    };
    this.updateRelatedChildFile(fileId, {
      uploads: Object.keys(retained).length ? retained : undefined,
    });
    return errors;
  }
  //#endregion

  //#region methods / update related child file
  private updateRelatedChildFile(
    id: number,
    changes: Partial<RelatedChildFileSelection>,
  ): void {
    this.childFiles.update(files =>
      files.map(file => (file.id === id ? { ...file, ...changes } : file)),
    );
  }
  //#endregion

  //#region methods / file selected
  async fileSelected(event: Event): Promise<void> {
    if (!(event.target instanceof HTMLInputElement)) {
      this.error.set(this.t.gettext('Unable to read the selected media file.'));
      return;
    }
    const input = event.target;
    const file = input.files?.[0];
    if (!file) {
      return;
    }
    const media = this.mediaAttachment();
    if (!media || !this.editing() || this.busy() || this.dialogOpen()) {
      input.value = '';
      return;
    }
    if (file.size > TAON_CMS_MAX_UPLOAD_BYTES) {
      input.value = '';
      this.error.set(this.fileTooLargeMessage(file));
      return;
    }
    const session = this.editorSession;
    const abort = new AbortController();
    this.mediaUploadAbort = abort;
    this.busy.set(true);
    this.uploading.set(true);
    this.uploadProgress.set(0);
    this.error.set('');
    try {
      const object = await this.api.uploadMedia(
        file,
        percentage => {
          if (!this.destroyRef.destroyed) {
            this.uploadProgress.set(percentage);
          }
        },
        abort.signal,
      );
      if (!this.destroyRef.destroyed && this.editorSession === session) {
        const fileName = object.fileName || file.name;
        this.mediaFileNames.update(names => ({
          ...names,
          [object.key]: fileName,
        }));
        if (object.downloadUrl) {
          this.uploadedMediaPreview.set({
            key: object.key,
            url: this.uploadedMediaUrl(object.downloadUrl, media.type),
            fileName,
          });
        }
        this.updateDraft(media.key, object.key);
        if (media.type === TaonCmsContentType.Video) {
          try {
            const blob = await generateVideoThumbnail(file);
            const extension = blob.type === 'image/webp' ? 'webp' : 'png';
            await this.storeThumbnail(
              new File([blob], `thumbnail.${extension}`, { type: blob.type }),
              session,
            );
          } catch (error: unknown) {
            console.error(
              '[taon-cms-post] Unable to generate thumbnail',
              error,
            );
            this.error.set(
              this.t.gettext(
                'The video was uploaded, but its thumbnail could not be generated. Upload a thumbnail or apply a default placeholder.',
              ),
            );
          }
        }
      }
    } catch (error: unknown) {
      if (abort.signal.aborted) {
        if (!this.destroyRef.destroyed) {
          this.error.set(this.t.gettext('The media upload was cancelled.'));
        }
      } else {
        console.error('[taon-cms-post] Unable to upload media', error);
        this.error.set(
          `${this.t.gettext('The media could not be uploaded. Please try again.')}${this.uploadErrorDetails(error)}`,
        );
      }
    } finally {
      if (this.mediaUploadAbort === abort) {
        this.mediaUploadAbort = null;
      }
      this.busy.set(false);
      this.uploading.set(false);
      this.uploadProgress.set(0);
      input.value = '';
    }
  }
  //#endregion

  //#region methods / cancel media upload
  cancelMediaUpload(): void {
    this.mediaUploadAbort?.abort();
  }
  //#endregion

  //#region methods / cancel related child uploads
  cancelRelatedChildUploads(): void {
    this.childUploadAbort?.abort();
  }
  //#endregion

  //#region methods / upload error helpers
  private fileTooLargeMessage(file: File): string {
    return this.t.gettext(
      'The file "[[ fileName ]]" is too large. The maximum upload size is 1 GB.',
      { fileName: file.name },
    );
  }

  private uploadErrorDetails(error: unknown): string {
    const message =
      (error as any)?.body?.json?.message ||
      (error instanceof Error ? error.message : '');
    return message ? ` (${message})` : '';
  }
  //#endregion

  //#region methods / remove media
  removeMedia(): void {
    const media = this.mediaAttachment();
    if (!media || !this.editing() || this.busy() || this.dialogOpen()) {
      return;
    }
    this.uploadedMediaPreview.set(null);
    this.playlistImportProgress.set(0);
    this.playlistImportStatus.set('');
    this.playlistImportWarning.set('');
    this.playlistImportError.set('');
    this.updateDraft(media.key, null);
  }
  //#endregion

  //#region methods / uploaded media URL
  private uploadedMediaUrl(url: string, type: TaonCmsContentType): string {
    if (type !== TaonCmsContentType.Attachment) {
      return url;
    }
    const parsedUrl = new URL(url);
    parsedUrl.searchParams.set('download', 'true');
    return parsedUrl.href;
  }
  //#endregion

  //#region methods / get media link
  private getMediaLink(
    slug: string,
    type: TaonCmsContentType,
  ): Promise<string> {
    switch (type) {
      case TaonCmsContentType.Video:
        return firstValueFrom(this.api.getVideoLinkBySlug(slug));
      case TaonCmsContentType.Audio:
        return firstValueFrom(this.api.getAudioLinkBySlug(slug));
      case TaonCmsContentType.Attachment:
        return this.api.getAttachmentLinkBySlug(slug);
      default:
        return Promise.reject(new Error('This post type has no media.'));
    }
  }
  //#endregion

  //#region methods / get media link for viewing
  private async getMediaLinkForView(
    slug: string,
    type: TaonCmsContentType,
  ): Promise<string> {
    try {
      switch (type) {
        case TaonCmsContentType.Video:
          return await this.api.getPublicVideoLinkBySlug(slug);
        case TaonCmsContentType.Audio:
          return await this.api.getPublicAudioLinkBySlug(slug);
        case TaonCmsContentType.Attachment:
          return await this.api.getPublicAttachmentLinkBySlug(slug);
        default:
          throw new Error('This post type has no media.');
      }
    } catch {
      return this.getMediaLink(slug, type);
    }
  }
  //#endregion

  //#region methods / media file name
  mediaFileName(key: string): string {
    const fileName = this.mediaFileNames()[key];
    if (fileName) {
      return fileName;
    }
    const uploaded = this.uploadedMediaPreview();
    if (uploaded?.key === key) {
      return uploaded.fileName;
    }
    const storedName = key.split('/').pop() || key;
    return storedName.replace(/^[0-9a-f-]{36}__/i, '');
  }
  //#endregion

  //#region methods / update slug
  updateSlug(event: Event): void {
    if (event.target instanceof HTMLInputElement) {
      this.updateDraft('slug', event.target.value);
    }
  }

  selectRequiredSlug(slug: string | null): void {
    if (slug && this.requiredSlugs.includes(slug)) {
      this.updateDraft('slug', slug);
    }
  }
  //#endregion

  //#region methods / edit
  edit(): void {
    if (this.mode() !== 'view' || this.busy() || this.dialogOpen()) {
      return;
    }
    if (!this.requirePost()) {
      return;
    }
    this.error.set('');
    this.mode.set('edit');
  }
  //#endregion

  //#region methods / cancel
  cancel(): void {
    if (this.busy() || this.dialogOpen()) {
      return;
    }
    this.setPost(this.currentPost());
    this.error.set('');
    if (this.editing()) {
      this.mode.set('view');
    }
    this.cancelled.emit();
  }
  //#endregion

  //#region methods / save
  save(): void {
    if (this.busy() || this.dialogOpen() || !this.editing()) {
      return;
    }
    if (!this.canSave()) {
      this.error.set(this.t.gettext('A title and slug are required.'));
      return;
    }
    if (this.mode() === 'add') {
      this.persist(
        this.api.createContent({
          ...this.draft(),
          relatedPostIds: this.relatedPosts().map(post => post.id),
          permissionIds: this.permissions().map(permission => permission.id),
          applyPermissionsToRelatedPosts: this.applyPermissionsToRelatedPosts(),
          applyVisibilityToRelatedPosts: this.applyVisibilityToRelatedPosts(),
          status: this.draftStatus(),
          applicationHook: this.useAsApplicationHook()
            ? this.selectedApplicationHook()
            : null,
        }),
      );
    } else {
      const post = this.requirePost();
      if (post) {
        this.persist(this.api.updateContent(post.id, this.updateInput(post)));
      }
    }
  }
  //#endregion

  //#region methods / status selection
  selectStatus(): void {
    if (this.statusControlDisabled() || this.mode() === 'view-clean') {
      return;
    }
    const currentStatus = this.draftStatus();
    this.dialogOpen.set(true);
    const ref = this.dialog.open<
      TaonCmsPostChoiceDialogComponent<TaonCmsContentFields['status']>,
      TaonCmsPostChoiceDialogData<TaonCmsContentFields['status']>,
      TaonCmsContentFields['status']
    >(TaonCmsPostChoiceDialogComponent, {
      data: {
        title: this.t.gettext('Change post status'),
        options: [
          { value: 'published', label: this.t.gettext('Published') },
          { value: 'draft', label: this.t.gettext('Draft') },
          { value: 'archived', label: this.t.gettext('Archived') },
        ],
        selected: currentStatus,
      },
      disableClose: true,
    });
    ref
      .afterClosed()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(status => {
        this.dialogOpen.set(false);
        if (!status || status === currentStatus) {
          return;
        }
        if (this.mode() === 'add') {
          this.draftStatus.set(status);
          return;
        }
        if (this.editing() && !this.canSave()) {
          this.error.set(this.t.gettext('A title and slug are required.'));
          return;
        }
        const post = this.requirePost();
        if (!post) {
          return;
        }
        this.persist(
          this.api.updateContent(post.id, {
            ...(this.editing()
              ? this.updateInput(post)
              : { expectedVersion: post.version }),
            status,
            ...(status === 'published' && post.status !== 'published'
              ? { publishedAt: new Date() }
              : {}),
          }),
        );
      });
  }
  //#endregion

  //#region methods / generate placeholder text
  private isEmptyContent(value: string): boolean {
    if (/<(?:img|video|audio|iframe|object|embed|table|hr)\b/i.test(value)) {
      return false;
    }
    return !value
      .replace(/<[^>]*>/g, '')
      .replace(/&(?:nbsp|#160|#x0*a0);/gi, ' ')
      .trim();
  }

  //#region methods / generate lorem ipsum
  generateLoremIpsum(field: 'excerpt' | 'body'): void {
    if (!this.editing() || this.busy() || this.dialogOpen()) {
      return;
    }
    const existing = this.draft()[field] ?? '';
    if (!this.isEmptyContent(existing)) {
      return;
    }
    const title = this.draft().title.trim() || this.t.gettext('this post');
    if (field === 'excerpt') {
      this.updateDraft(
        'excerpt',
        `Lorem ipsum dolor sit amet, ${title}; consectetur adipiscing elit.`,
      );
      return;
    }
    const description =
      `Lorem ipsum dolor sit amet, ${title}. ` +
      'Consectetur adipiscing elit. Integer nec odio. Praesent libero. ' +
      'Sed cursus ante dapibus diam. Sed nisi. Nulla quis sem at nibh ' +
      'elementum imperdiet. Duis sagittis ipsum. Praesent mauris. Fusce ' +
      'nec tellus sed augue semper porta.';
    const escapedDescription = description
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
    this.updateDraft('body', `<p>${escapedDescription}</p>`);
    const editor = this.contentEditor();
    if (editor) {
      this.loadingEditorContent = true;
      try {
        editor.setContent(this.draft().body);
      } finally {
        this.loadingEditorContent = false;
      }
    }
  }
  //#endregion
  //#endregion

  //#region methods / revert
  revert(): void {
    const post = this.requirePost();
    if (
      !post ||
      this.busy() ||
      this.dialogOpen() ||
      this.mode() === 'view-clean'
    ) {
      return;
    }
    this.dialogOpen.set(true);
    const ref = this.dialog.open<
      TaonCmsRevisionChooserComponent,
      TaonCmsContentEntity,
      TaonCmsContentEntity
    >(TaonCmsRevisionChooserComponent, {
      data: post,
      width: '560px',
      maxWidth: '95vw',
      disableClose: true,
    });
    ref
      .afterClosed()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(restored => {
        this.dialogOpen.set(false);
        if (restored) {
          this.acceptPost(restored);
        }
      });
  }
  //#endregion

  //#region methods / delete
  delete(): void {
    const post = this.requirePost();
    if (
      !post ||
      this.busy() ||
      this.dialogOpen() ||
      this.mode() === 'view-clean' ||
      this.mode() === 'add'
    ) {
      return;
    }
    const archived = post.status === 'archived';
    this.dialogOpen.set(true);
    const ref = this.dialog.open(TaonConfirmDialogComponent, {
      data: {
        title: archived
          ? this.t.gettext('Permanently delete post?')
          : this.t.gettext('Archive post?'),
        message: archived
          ? this.t.gettext(
              'This permanently deletes the post and its assets. This action cannot be undone.',
            )
          : this.t.gettext(
              'This archives the post. It can be restored from its revisions.',
            ),
        confirmText: archived
          ? this.t.gettext('Permanently delete')
          : this.t.gettext('Delete'),
      },
    });
    ref
      .afterClosed()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(confirmed => {
        this.dialogOpen.set(false);
        if (confirmed) {
          if (!archived) {
            this.persist(this.api.deleteContent(post.id, post.version), true);
            return;
          }
          this.busy.set(true);
          this.error.set('');
          this.api
            .permanentlyDeleteContent(post.id, post.version)
            .pipe(
              takeUntilDestroyed(this.destroyRef),
              finalize(() => this.busy.set(false)),
            )
            .subscribe({
              next: () => this.deleted.emit(post),
              error: (error: unknown) => {
                console.error(
                  '[taon-cms-post] Unable to permanently delete post',
                  error,
                );
                this.error.set(
                  this.t.gettext(
                    'The post could not be permanently deleted. Please refresh before retrying.',
                  ),
                );
              },
            });
        }
      });
  }
  //#endregion

  //#region methods / duplicate
  duplicate(): void {
    if (this.busy() || this.dialogOpen() || this.mode() === 'view-clean') {
      return;
    }
    const post = this.requirePost();
    if (!post) {
      return;
    }
    this.busy.set(true);
    this.error.set('');
    this.api
      .listRelatedPosts(post.id)
      .pipe(takeUntilDestroyed(this.destroyRef), take(1))
      .subscribe({
        next: children => {
          if (!children.length) {
            this.runDuplication(post, false);
            return;
          }
          this.dialogOpen.set(true);
          const ref = this.dialog.open<
            TaonCmsPostChoiceDialogComponent<'single' | 'hierarchy'>,
            TaonCmsPostChoiceDialogData<'single' | 'hierarchy'>,
            'single' | 'hierarchy'
          >(TaonCmsPostChoiceDialogComponent, {
            data: {
              title: this.t.gettext('Duplicate post'),
              options: [
                {
                  value: 'single',
                  label: this.t.gettext('Duplicate only this post'),
                },
                {
                  value: 'hierarchy',
                  label: this.t.gettext('Duplicate this post and its children'),
                },
              ],
              selected: 'single',
            },
            disableClose: true,
          });
          ref
            .afterClosed()
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe(choice => {
              this.dialogOpen.set(false);
              if (!choice) {
                this.busy.set(false);
                return;
              }
              this.runDuplication(post, choice === 'hierarchy');
            });
        },
        error: (error: unknown) => {
          console.error(
            '[taon-cms-post] Unable to load children for duplication',
            error,
          );
          this.busy.set(false);
          this.error.set(
            this.t.gettext(
              'The post could not be duplicated. Please try again.',
            ),
          );
        },
      });
  }

  //#region methods / run duplication
  private runDuplication(
    post: TaonCmsContentEntity,
    includeChildren: boolean,
  ): void {
    this.api
      .duplicateContent(post.id, includeChildren)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.busy.set(false)),
      )
      .subscribe({
        next: duplicate => this.duplicated.emit(duplicate),
        error: (error: unknown) => {
          console.error('[taon-cms-post] Unable to duplicate post', error);
          this.error.set(
            this.t.gettext(
              'The post could not be duplicated. Please try again.',
            ),
          );
        },
      });
  }
  //#endregion
  //#endregion

  //#region methods / update input
  private updateInput(post: TaonCmsContentEntity): TaonCmsUpdateContent {
    return {
      ...this.draft(),
      relatedPostIds: this.relatedPosts().map(related => related.id),
      ...(this.permissionSource()
        ? {}
        : {
            permissionIds: this.permissions().map(permission => permission.id),
          }),
      applyPermissionsToRelatedPosts: this.applyPermissionsToRelatedPosts(),
      applyVisibilityToRelatedPosts: this.applyVisibilityToRelatedPosts(),
      applicationHook: this.useAsApplicationHook()
        ? this.selectedApplicationHook()
        : null,
      expectedVersion: post.version,
    };
  }
  //#endregion

  //#region methods / require post
  private requirePost(): TaonCmsContentEntity | null {
    const post = this.currentPost();
    if (!post) {
      this.error.set(this.t.gettext('No post is loaded.'));
    }
    return post;
  }
  //#endregion

  //#region methods / set post
  private setPost(post: TaonCmsContentEntity | null): void {
    this.editorSession += 1;
    this.taxonomyLoad?.unsubscribe();
    this.taxonomyLoading.set(false);
    this.taxonomyError.set('');
    this.releaseThumbnailPreview();
    this.stagedThumbnail.set(null);
    this.tagSearch.set('');
    this.relatedPostsLoad?.unsubscribe();
    this.applicationHooksLoad?.unsubscribe();
    this.permissionsLoad?.unsubscribe();
    this.relatedPostsLoading.set(false);
    this.relatedPostsError.set('');
    this.applicationHooksLoading.set(false);
    this.applicationHooksError.set('');
    this.permissionsLoading.set(false);
    this.permissionsError.set('');
    this.uploadedMediaPreview.set(null);
    this.mediaPreviewSignature = '';
    this.mediaPreviewRequest += 1;
    if ((post?.id ?? null) !== this.childTitlePrefixParentId) {
      this.childTitlePrefixParentId = post?.id ?? null;
      this.childTitlePrefixEdited = false;
      this.childTitlePrefix.set(post ? `${post.title} child` : '');
      this.childFiles.set([]);
      this.childBatchError.set('');
    } else if (post && !this.childTitlePrefixEdited) {
      this.childTitlePrefix.set(`${post.title} child`);
    }
    this.currentPost.set(post);
    this.loadVisibilityConfiguration(
      post && this.mode() !== 'view-clean' ? post : null,
    );
    this.loadParentPost(post && this.mode() !== 'view-clean' ? post : null);
    this.loadPostVersionLinks(
      post && this.mode() !== 'view-clean' ? post : null,
    );
    this.relatedPosts.set(post?.relatedPosts ?? []);
    this.permissions.set(post?.permissions ?? []);
    this.permissionSource.set(null);
    this.applyPermissionsToRelatedPosts.set(
      post?.applyPermissionsToRelatedPosts ?? false,
    );
    this.applyVisibilityToRelatedPosts.set(
      post?.applyVisibilityToRelatedPosts ?? false,
    );
    this.draftStatus.set(
      post?.status === 'published' || post?.status === 'archived'
        ? post.status
        : 'draft',
    );
    this.selectedPermissionId.set(null);
    this.setApplicationHookSelection(post, this.applicationHooks());
    this.draft.set({
      type: post?.type ?? TaonCmsContentType.Normal,
      title: post?.title ?? '',
      slug: post?.slug ?? '',
      excerpt: post?.excerpt ?? '',
      body: post?.body ?? '',
      videoKey: post?.videoKey ?? null,
      youtubeVideoId: post?.youtubeVideoId ?? null,
      youtubeVideoUrl: post?.youtubeVideoUrl ?? null,
      audioKey: post?.audioKey ?? null,
      attachmentKey: post?.attachmentKey ?? null,
      thumbnailKey: post?.thumbnailKey ?? null,
      categoryId: post?.categoryId ?? null,
      tagIds: [],
    });
    if ((post?.type ?? TaonCmsContentType.Normal) === TaonCmsContentType.JsonTable) {
      this.loadJsonTableData(post?.body ?? null);
    } else {
      this.jsonTableData.set({ version: 1, columns: [], rows: [] });
      this.jsonTableValidationError.set('');
    }
    if (
      post &&
      post.relatedPosts === undefined &&
      this.mode() !== 'view-clean'
    ) {
      this.loadRelatedPosts();
    }
    if (post && this.mode() !== 'view-clean') {
      this.loadPermissions();
    }
    if (this.editing()) {
      this.loadTaxonomy();
    }
  }
  //#endregion

  setJsonTableData(value: TaonSpreadsheetData): void {
    try {
      const data = validateSpreadsheetData(value);
      this.jsonTableData.set(data);
      this.draft.update(draft => ({
        ...draft,
        body: JSON.stringify(data),
      }));
    } catch (error) {
      this.jsonTableValidationError.set(
        error instanceof Error ? error.message : 'JSON Table data is invalid.',
      );
    }
  }

  private loadJsonTableData(body: string | null): void {
    try {
      const data = parseSpreadsheetDocument(body);
      this.jsonTableData.set(data);
      this.draft.update(draft => ({
        ...draft,
        body: JSON.stringify(data),
      }));
      this.jsonTableValidationError.set('');
    } catch (error) {
      this.jsonTableData.set({ version: 1, columns: [], rows: [] });
      this.jsonTableValidationError.set(
        error instanceof Error ? error.message : 'JSON Table data is invalid.',
      );
    }
  }

  //#region methods / set application hook selection
  private setApplicationHookSelection(
    post: TaonCmsContentEntity | null,
    hooks: TaonCmsApplicationHookEntity[],
  ): void {
    const assignedHook =
      post?.applicationHook !== undefined
        ? post.applicationHook?.hook
        : hooks.find(applicationHook => applicationHook.contentId === post?.id)
            ?.hook;
    this.useAsApplicationHook.set(!!assignedHook);
    this.selectedApplicationHook.set(assignedHook ?? null);
  }
  //#endregion

  //#region methods / accept post
  private acceptPost(post: TaonCmsContentEntity): void {
    this.setPost(post);
    this.error.set('');
    this.mode.set('view');
    this.changed.emit(post);
  }
  //#endregion

  //#region methods / persist
  private persist(
    request: Observable<TaonCmsContentEntity>,
    deleting = false,
  ): void {
    if (this.busy() || this.dialogOpen() || this.mode() === 'view-clean') {
      return;
    }
    this.busy.set(true);
    this.error.set('');
    request
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.busy.set(false)),
      )
      .subscribe({
        next: post => {
          this.acceptPost(post);
          if (deleting) {
            this.deleted.emit(post);
          }
        },
        error: (error: unknown) => {
          console.error('[taon-cms-post] Unable to save post', error);
          this.error.set(
            this.t.gettext(
              'The post could not be saved. Check the slug and your connection. If another user changed it, close and reopen the post before retrying.',
            ),
          );
        },
      });
  }
  //#endregion
}
