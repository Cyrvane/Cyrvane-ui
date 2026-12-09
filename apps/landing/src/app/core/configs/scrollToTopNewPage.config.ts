// import { inject } from '@angular/core';
// import { ViewportScroller } from '@angular/common';
// import { Router } from '@angular/router';
// import { Scroll } from '@angular/router';

// export const ScrollToTopNewPageConfig = () => {
//   const scroller = inject(ViewportScroller);
//   const subscription = inject(Router).events.subscribe((event) => {
//     if (!(event instanceof Scroll)) {
//       return;
//     }
//     if (event.position !== null) {
//       scroller.scrollToPosition(event.position, { behavior: 'instant' });
//     } else if (event.anchor !== null) {
//       const reduced =
//         typeof window !== 'undefined' &&
//         window.matchMedia('(prefers-reduced-motion: reduce)').matches;
//       scroller.scrollToAnchor(event.anchor, { behavior: reduced ? 'instant' : 'smooth' });
//     } else {
//       scroller.scrollToPosition([0, 0], { behavior: 'instant' });
//     }
//   });
//   inject(DestroyRef).onDestroy(() => subscription.unsubscribe());
// };
