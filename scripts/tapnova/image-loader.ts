/** On the sandbox the page may load pictures from its own address only: catalog pictures go through /api/_img. */
export default function sandboxLoader({ src, width }: { src: string; width: number }): string {
  // pictures added in the dashboard are served by the app, which lives under /api there
  if (src.startsWith("/media/")) return `/api${src}`;
  return src.startsWith("/api/_img/") ? `${src}${src.includes("?") ? "&" : "?"}width=${width}` : src;
}
