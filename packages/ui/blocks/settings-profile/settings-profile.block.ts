import { Component, computed, signal, viewChild } from '@angular/core';
import { FormField, email, form, maxLength, required, submit } from '@angular/forms/signals';
import { LucideBadgeCheck, LucideCircleCheck, LucideMapPin, LucideTrash2 } from '@lucide/angular';
import {
  CyrAvatarComponent,
  CyrButtonComponent,
  CyrDialogComponent,
  CyrFileUploadComponent,
  CyrImageEditorComponent,
  CyrInputTextComponent,
  CyrSelectComponent,
  CyrTabNavComponent,
  CyrTabNavLinkDirective,
  CyrTextareaComponent,
  type FileSelectEvent,
} from '@ui';

interface Profile {
  name: string;
  username: string;
  title: string;
  bio: string;
  language: string;
  timeZone: string;
  dateFormat: string;
}

const SAVED: Profile = {
  name: 'Avery Chen',
  username: 'avery',
  title: 'Product designer',
  bio: 'Designs the onboarding and billing flows. Ask me about forms.',
  language: 'English (United States)',
  timeZone: 'America/Los_Angeles',
  dateFormat: 'MM/DD/YYYY',
};

const TABS = ['Profile', 'Security', 'Notifications', 'Billing', 'Team', 'API'];
const LANGUAGES = ['English (United States)', 'English (United Kingdom)', 'Español', 'Français', 'Deutsch', 'Português (Brasil)'];
const TIME_ZONES = ['America/Los_Angeles', 'America/Denver', 'America/Chicago', 'America/New_York', 'America/Sao_Paulo', 'Europe/London', 'Europe/Madrid', 'Asia/Tokyo', 'Australia/Sydney'];
const DATE_FORMATS = ['MM/DD/YYYY', 'DD/MM/YYYY', 'YYYY-MM-DD'];
const BIO_MAX = 160;

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * The profile page of the account settings: photo with preview, name, public username, title and a short
 * bio, the sign-in email with a verified mark and a change that needs confirmation, language, time zone
 * and date format with a live example, a bar that appears with unsaved changes, and account deletion that
 * asks to type the username.
 */
@Component({
  selector: 'app-settings-profile-block',
  imports: [
    FormField,
    LucideBadgeCheck,
    LucideCircleCheck,
    LucideMapPin,
    LucideTrash2,
    CyrAvatarComponent,
    CyrButtonComponent,
    CyrDialogComponent,
    CyrFileUploadComponent,
    CyrImageEditorComponent,
    CyrInputTextComponent,
    CyrSelectComponent,
    CyrTabNavComponent,
    CyrTabNavLinkDirective,
    CyrTextareaComponent,
  ],
  host: { class: 'block bg-background p-4 pb-24 text-foreground sm:p-6 sm:pb-24' },
  template: `
    <div class="mx-auto w-full max-w-5xl">
      <header>
        <h2 class="text-2xl font-semibold tracking-tight">Settings</h2>
        <p class="mt-1 text-sm text-muted-foreground">Manage your account and how the workspace works for you.</p>
      </header>
      <cyr-tab-nav class="mt-6" ariaLabel="Settings">
        @for (tab of tabs; track tab) {
          <a cyrTabNavLink href="#" [active]="tab === 'Profile'" (click)="$event.preventDefault()">{{ tab }}</a>
        }
      </cyr-tab-nav>

      <form id="profile-form" novalidate (submit)="save($event)">
        <section class="grid grid-cols-[minmax(0,1fr)] gap-6 border-b border-border py-8 lg:grid-cols-[16rem_minmax(0,1fr)]" aria-labelledby="profile-public">
          <div>
            <h3 id="profile-public" class="font-semibold">Public profile</h3>
            <p class="mt-1 text-sm text-muted-foreground">What your teammates see next to your comments and tasks.</p>
          </div>
          <div class="grid gap-5">
            <div class="flex flex-wrap items-center gap-4">
              <cyr-avatar size="xl" [src]="photo()" [initials]="initials()" [alt]="'Photo of ' + model().name" />
              <div class="grid gap-1.5">
                <div class="flex flex-wrap gap-2">
                  <cyr-file-upload mode="basic" [showFileLabel]="false" accept="image/png,image/jpeg,image/webp" chooseLabel="Change photo" [maxFileSize]="2000000" [auto]="true" [customUpload]="true" (onSelect)="pickPhoto($event)" />
                  @if (photo()) {
                    <cyr-button variant="ghost" (pressed)="photo.set('')">Remove</cyr-button>
                  }
                </div>
                <p class="text-xs text-muted-foreground">PNG, JPG or WebP, up to 2 MB. Square images look best.</p>
              </div>
            </div>
            <div class="grid gap-4 sm:grid-cols-2">
              <cyr-input-text label="Full name" autocomplete="name" [formField]="profileForm.name" />
              <cyr-input-text label="Username" autocomplete="username" [helpText]="'Your profile is at app.example.com/' + (model().username || 'username')" [formField]="profileForm.username" />
              <cyr-input-text class="sm:col-span-2" label="Title" helpText="Optional. Shown under your name." [formField]="profileForm.title" />
              <div class="sm:col-span-2">
                <cyr-textarea label="Bio" [rows]="3" [formField]="profileForm.bio" />
                <p class="mt-1.5 text-right text-xs" [class.text-destructive]="model().bio.length > bioMax" [class.text-muted-foreground]="model().bio.length <= bioMax" aria-live="polite">
                  {{ model().bio.length }} / {{ bioMax }}
                </p>
              </div>
            </div>
          </div>
        </section>

        <section class="grid grid-cols-[minmax(0,1fr)] gap-6 border-b border-border py-8 lg:grid-cols-[16rem_minmax(0,1fr)]" aria-labelledby="profile-email">
          <div>
            <h3 id="profile-email" class="font-semibold">Email</h3>
            <p class="mt-1 text-sm text-muted-foreground">Used to sign in and for receipts. Never shown to others.</p>
          </div>
          <div class="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-border p-4">
            <div class="min-w-0">
              <p class="flex items-center gap-2 font-medium">
                <span class="truncate">{{ email() }}</span>
                <span class="inline-flex items-center gap-1 rounded-full bg-green-100 px-2.5 py-0.5 text-xs font-semibold text-green-800 dark:bg-green-950 dark:text-green-300">
                  <svg lucideBadgeCheck size="12" aria-hidden="true" />Verified
                </span>
              </p>
              @if (pendingEmail()) {
                <p class="mt-1 text-sm text-muted-foreground">We sent a link to {{ pendingEmail() }}. The change applies when you open it.</p>
              }
            </div>
            <cyr-button variant="outline" (pressed)="changingEmail.set(true)">Change email</cyr-button>
          </div>
        </section>

        <section class="grid grid-cols-[minmax(0,1fr)] gap-6 border-b border-border py-8 lg:grid-cols-[16rem_minmax(0,1fr)]" aria-labelledby="profile-region">
          <div>
            <h3 id="profile-region" class="font-semibold">Language and region</h3>
            <p class="mt-1 text-sm text-muted-foreground">How dates, times and the interface appear to you.</p>
          </div>
          <div class="grid gap-4 sm:grid-cols-2">
            <cyr-select class="sm:col-span-2" label="Language" [options]="languages" [formField]="profileForm.language" />
            <div class="grid gap-1.5">
              <cyr-select label="Time zone" [options]="timeZones" [formField]="profileForm.timeZone" />
              <cyr-button variant="link" buttonClass="!h-auto !px-0 !py-0" (pressed)="detectZone()">
                <svg lucideMapPin size="14" aria-hidden="true" />Use the time zone of this device
              </cyr-button>
            </div>
            <cyr-select label="Date format" [options]="dateFormats" [formField]="profileForm.dateFormat" />
            <p class="rounded-md bg-muted px-3 py-2 text-sm text-muted-foreground sm:col-span-2">
              Example: <span class="font-medium text-foreground">{{ example() }}</span>
            </p>
          </div>
        </section>
      </form>

      <section class="grid grid-cols-[minmax(0,1fr)] gap-6 py-8 lg:grid-cols-[16rem_minmax(0,1fr)]" aria-labelledby="profile-delete">
        <div>
          <h3 id="profile-delete" class="font-semibold">Delete account</h3>
          <p class="mt-1 text-sm text-muted-foreground">Removes your profile and signs you out everywhere.</p>
        </div>
        <div class="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-destructive/40 p-4">
          <p class="max-w-md text-sm">Your tasks and comments stay in the workspace, shown as from a former member. This cannot be undone.</p>
          <cyr-button variant="destructive" (pressed)="deleting.set(true)"><svg lucideTrash2 size="16" aria-hidden="true" />Delete account</cyr-button>
        </div>
      </section>
    </div>

    @if (dirty() || saved()) {
      <div class="fixed inset-x-0 bottom-0 z-10 border-t border-border bg-background/95 backdrop-blur" role="region" aria-label="Unsaved changes">
        <div class="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          @if (saved() && !dirty()) {
            <p class="flex items-center gap-2 text-sm" role="status"><svg lucideCircleCheck size="16" class="text-green-600 dark:text-green-400" aria-hidden="true" />Changes saved</p>
          } @else {
            <p class="text-sm" role="status">You have unsaved changes</p>
            <div class="flex gap-2">
              <cyr-button variant="ghost" [disabled]="saving()" (pressed)="discard()">Discard</cyr-button>
              <cyr-button [loading]="saving()" (pressed)="save()">Save changes</cyr-button>
            </div>
          }
        </div>
      </div>
    }

    <cyr-dialog width="34rem" header="Adjust your photo" [(visible)]="cropping" (onShow)="startCrop()">
      <div class="grid gap-4">
        <p class="text-sm text-muted-foreground">Drag the square to choose what shows in your avatar. You can also rotate the photo.</p>
        @if (rawPhoto()) {
          <cyr-image-editor #editor ariaLabel="Photo to crop" [src]="rawPhoto()" [aspectRatio]="1" [showAdjustments]="false" [downloadable]="false" />
        }
        <div class="flex justify-end gap-2">
          <cyr-button variant="ghost" (pressed)="cropping.set(false)">Cancel</cyr-button>
          <cyr-button (pressed)="applyPhoto()">Use photo</cyr-button>
        </div>
      </div>
    </cyr-dialog>

    <cyr-dialog width="28rem" header="Change email" [(visible)]="changingEmail">
      <form class="grid gap-4" novalidate (submit)="sendEmailLink($event)">
        <p class="text-sm text-muted-foreground">We send a link to the new address. Until you open it, you keep signing in with {{ email() }}.</p>
        <cyr-input-text label="New email" type="email" autocomplete="email" [formField]="emailForm.email" />
        <div class="flex justify-end gap-2">
          <cyr-button variant="ghost" (pressed)="changingEmail.set(false)">Cancel</cyr-button>
          <cyr-button type="submit" [loading]="sending()">Send link</cyr-button>
        </div>
      </form>
    </cyr-dialog>

    <cyr-dialog width="28rem" header="Delete your account?" [(visible)]="deleting">
      <div class="grid gap-4">
        <p class="text-sm text-muted-foreground">To confirm, type your username <span class="font-mono font-medium text-foreground">{{ savedProfile().username }}</span>.</p>
        <cyr-input-text label="Username" autocomplete="off" [(value)]="confirmText" />
        <div class="flex justify-end gap-2">
          <cyr-button variant="ghost" (pressed)="deleting.set(false)">Cancel</cyr-button>
          <cyr-button variant="destructive" [disabled]="confirmText() !== savedProfile().username" (pressed)="deleting.set(false)">Delete account</cyr-button>
        </div>
      </div>
    </cyr-dialog>
  `,
})
export class SettingsProfileBlock {
  protected readonly tabs = TABS;
  protected readonly languages = LANGUAGES;
  protected readonly timeZones = TIME_ZONES;
  protected readonly dateFormats = DATE_FORMATS;
  protected readonly bioMax = BIO_MAX;

  protected readonly savedProfile = signal<Profile>(SAVED);
  protected readonly model = signal<Profile>({ ...SAVED });
  protected readonly profileForm = form(this.model, (path) => {
    required(path.name, { message: 'Enter your name.' });
    required(path.username, { message: 'Choose a username.' });
    maxLength(path.bio, BIO_MAX, { message: `Keep the bio under ${BIO_MAX} characters.` });
  });

  protected readonly photo = signal('');
  protected readonly rawPhoto = signal('');
  protected readonly cropping = signal(false);
  private readonly editor = viewChild<CyrImageEditorComponent>('editor');
  private readonly savedPhoto = signal('');
  protected readonly saving = signal(false);
  protected readonly saved = signal(false);

  protected readonly email = signal('avery@example.com');
  protected readonly pendingEmail = signal('');
  protected readonly changingEmail = signal(false);
  protected readonly sending = signal(false);
  protected readonly emailModel = signal({ email: '' });
  protected readonly emailForm = form(this.emailModel, (path) => {
    required(path.email, { message: 'Enter the new email.' });
    email(path.email, { message: 'Enter a valid email.' });
  });

  protected readonly deleting = signal(false);
  protected readonly confirmText = signal('');

  protected readonly dirty = computed(
    () => JSON.stringify(this.model()) !== JSON.stringify(this.savedProfile()) || this.photo() !== this.savedPhoto(),
  );

  protected readonly initials = computed(() =>
    this.model()
      .name.split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0].toUpperCase())
      .join(''),
  );

  protected readonly example = computed(() => {
    const { timeZone, dateFormat } = this.model();
    const parts = new Intl.DateTimeFormat('en-US', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit', hour: 'numeric', minute: '2-digit' }).formatToParts(new Date());
    const get = (type: string) => parts.find((part) => part.type === type)?.value ?? '';
    const date = dateFormat.replace('YYYY', get('year')).replace('MM', get('month')).replace('DD', get('day'));
    return `${date}, ${get('hour')}:${get('minute')} ${get('dayPeriod')}`;
  });

  protected pickPhoto(event: FileSelectEvent): void {
    const file = event.files[0];
    if (file) {
      this.rawPhoto.set(URL.createObjectURL(file));
      this.cropping.set(true);
    }
  }

  protected startCrop(): void {
    setTimeout(() => this.editor()?.startCrop(), 150);
  }

  protected applyPhoto(): void {
    const editor = this.editor();
    editor?.applyCrop();
    const url = editor?.toDataURL('image/jpeg', 0.9);
    if (url) {
      this.photo.set(url);
    }
    this.cropping.set(false);
  }

  protected detectZone(): void {
    const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    this.model.update((profile) => ({ ...profile, timeZone: TIME_ZONES.includes(zone) ? zone : profile.timeZone }));
  }

  protected discard(): void {
    this.model.set({ ...this.savedProfile() });
    this.photo.set(this.savedPhoto());
  }

  protected save(event?: Event): void {
    event?.preventDefault();
    void submit(this.profileForm, async () => {
      // What is on the screen now; a change made while it is saved stays unsaved.
      const profile = { ...this.model() };
      const photo = this.photo();
      this.saving.set(true);
      await wait(800);
      this.savedProfile.set(profile);
      this.savedPhoto.set(photo);
      this.saving.set(false);
      this.saved.set(true);
      setTimeout(() => this.saved.set(false), 2500);
      return undefined;
    });
  }

  protected sendEmailLink(event: Event): void {
    event.preventDefault();
    void submit(this.emailForm, async () => {
      const { email } = this.emailModel();
      this.sending.set(true);
      await wait(700);
      this.sending.set(false);
      this.pendingEmail.set(email);
      this.emailModel.set({ email: '' });
      this.changingEmail.set(false);
      return undefined;
    });
  }
}
