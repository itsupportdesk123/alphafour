/**
 * Fades out the logo loading screen from index.html. Called once the first page is actually on screen,
 * and kept up for at least 0.8 s from the start of the load so it reads as a deliberate screen.
 */
export function hideBootLoader() {
  const boot = document.getElementById('boot-loader');
  if (!boot || boot.classList.contains('is-done')) return;
  setTimeout(() => {
    requestAnimationFrame(() => {
      boot.classList.add('is-done');
      setTimeout(() => boot.remove(), 600);
    });
  }, Math.max(0, 800 - performance.now()));
}
