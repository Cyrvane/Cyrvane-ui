/** One file of the video, for browsers that support different formats. */
export interface CyrVideoSource {
  src: string;
  /** MIME type, such as `video/webm` or `video/mp4`, so the browser skips files it cannot play. */
  type?: string;
}

/** A text track (WebVTT file) with subtitles or captions. */
export interface CyrVideoTrack {
  src: string;
  /** Language of the track, such as `en` or `es`. */
  srclang: string;
  /** Name shown to users, such as `English`. */
  label: string;
  /** `captions` also describe sounds; `subtitles` translate the dialogue. Default: `subtitles`. */
  kind?: 'subtitles' | 'captions';
  /** Shows this track from the start. */
  default?: boolean;
}
