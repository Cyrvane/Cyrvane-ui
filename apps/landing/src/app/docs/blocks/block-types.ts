import type { Type } from '@angular/core';

/** A block of the catalog, as packages/ui/scripts/build-blocks.mjs reads it from its folder. */
export interface BlockEntry {
  readonly slug: string;
  readonly group: string;
  readonly category: string;
  readonly selector: string;
  /** Fixed height of the preview, for blocks that fill the screen (an app shell). */
  readonly height?: string;
  /** Components of the library it uses, as the CLI names them. */
  readonly dependencies: readonly string[];
  /** Packages it needs besides Angular, with their version. */
  readonly packages: readonly string[];
  /** Its files, the main one first. */
  readonly files: readonly string[];
}

export interface BlockCategory {
  readonly id: string;
  readonly blocks: readonly string[];
}

export interface BlockGroup {
  readonly id: string;
  readonly categories: readonly BlockCategory[];
}

export type BlockLoader = () => Promise<Type<unknown>>;
export type BlockSourceLoader = () => Promise<Readonly<Record<string, string>>>;
