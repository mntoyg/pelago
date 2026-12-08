// Which screen may be rebuilt when new data arrives: only the ones that show status, never one that holds typed input
// (fuel, price, pins) or a position the user just asked for (sos).
export const STATUS_VIEWS = ['go', 'sea', 'data', 'admin'];

// Rebuilds the current screen when it is a status screen, keeping the scroll position. True when it did.
export function refreshStatusView(currentView, show, view) {
  if (!STATUS_VIEWS.includes(currentView)) return false;
  // The workspace scrolls in its inner .wb panel, which is a new element after the rebuild: look it up both times.
  const scroller = () => (view && view.querySelector && view.querySelector('.wb')) || view;
  const top = scroller() ? scroller().scrollTop : 0;
  show(currentView);
  if (scroller()) scroller().scrollTop = top;
  return true;
}
