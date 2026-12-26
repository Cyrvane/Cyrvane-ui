export type FileUploadMode = 'advanced' | 'basic';
export type FileUploadMethod = 'post' | 'put';

/** Validation error of a rejected file. */
export interface FileUploadMessage {
  /** Type of validation that failed. */
  kind: 'size' | 'type' | 'limit';
  summary: string;
  detail: string;
}

export interface FileSelectEvent {
  originalEvent: Event;
  /** Valid files added in this selection. */
  files: readonly File[];
  /** Full queue after the selection. */
  currentFiles: readonly File[];
}

export interface FileRemoveEvent {
  originalEvent: Event;
  file: File;
}

export interface FileRemoveUploadedEvent {
  file: File;
}

export interface FileBeforeUploadEvent {
  xhr: XMLHttpRequest;
  formData: FormData;
}

export interface FileSendEvent {
  xhr: XMLHttpRequest;
  formData: FormData;
}

export interface FileProgressEvent {
  originalEvent: ProgressEvent;
  /** Percentage from 0 to 100. */
  progress: number;
}

export interface FileUploadEvent {
  originalEvent: ProgressEvent;
  xhr: XMLHttpRequest;
  files: readonly File[];
}

export interface FileUploadErrorEvent {
  xhr: XMLHttpRequest;
  files: readonly File[];
}

export interface FileUploadHandlerEvent {
  /** Files to upload. A file is given once, unless the upload is asked for again to retry it. */
  files: readonly File[];
  /** Moves the files to the uploaded list, except the ones removed from the queue meanwhile. */
  complete: () => void;
}

export interface FileUploadFileTemplateContext {
  $implicit: File;
  index: number;
  /** Removes the file from the queue. */
  remove: (event: Event) => void;
}

export interface FileUploadHeaderTemplateContext {
  files: readonly File[];
  uploadedFiles: readonly File[];
  chooseCallback: () => void;
  clearCallback: () => void;
  uploadCallback: () => void;
}

export interface FileUploadContentTemplateContext {
  files: readonly File[];
  uploadedFiles: readonly File[];
  progress: number;
  messages: readonly FileUploadMessage[];
  chooseCallback: () => void;
  clearCallback: () => void;
  removeFileCallback: (event: Event, index: number) => void;
  removeUploadedFileCallback: (index: number) => void;
}

export interface FileUploadFileLabelTemplateContext {
  files: readonly File[];
}
