/** Canvases whose renderer is gone and whose context is about to be given back. */
const leaving = new WeakMap<HTMLCanvasElement, ReturnType<typeof setTimeout>>();
/** What brings back the context of a canvas that was given back: a lost context no longer offers it. */
const released = new WeakMap<HTMLCanvasElement, WEBGL_lose_context>();

/** The context of the canvas is lost for now: `webglcontextrestored` says when it is back. */
export class GlContextLost extends Error {
  constructor() {
    super('The WebGL context is lost');
  }
}

/**
 * WebGL2 context of a canvas for a new renderer, or null where there is none. A canvas has one context
 * for life, so one that the last renderer gave back is asked for again, and arrives with an event.
 */
export function openGl(canvas: HTMLCanvasElement, attributes: WebGLContextAttributes): WebGL2RenderingContext | null {
  clearTimeout(leaving.get(canvas));
  leaving.delete(canvas);
  const gl = canvas.getContext('webgl2', attributes);
  if (gl?.isContextLost()) {
    // Not before the canvas has heard of the loss.
    setTimeout(() => released.get(canvas)?.restoreContext());
    throw new GlContextLost();
  }
  return gl;
}

/**
 * Gives the context of a canvas back: a page has a few of them, and past that the browser takes the one
 * of the oldest canvas, which goes blank. It waits a moment, for a new renderer on the same canvas.
 */
export function closeGl(canvas: HTMLCanvasElement, gl: WebGL2RenderingContext): void {
  clearTimeout(leaving.get(canvas));
  leaving.set(
    canvas,
    setTimeout(() => {
      leaving.delete(canvas);
      const extension = gl.getExtension('WEBGL_lose_context');
      if (extension) {
        released.set(canvas, extension);
        // Only a loss that was accepted can be undone, if the canvas is used again.
        canvas.addEventListener('webglcontextlost', (event) => event.preventDefault(), { once: true });
        extension.loseContext();
      }
    }),
  );
}
