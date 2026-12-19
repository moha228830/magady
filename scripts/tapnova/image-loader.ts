/** On the sandbox the page may load pictures from its own address only: catalog pictures go through /api/_img. */
export default function sandboxLoader({ src, width }: { src: string; width: number }): string {
  return src.startsWith("/api/_img/") ? `${src}${src.includes("?") ? "&" : "?"}width=${width}` : src;
}
