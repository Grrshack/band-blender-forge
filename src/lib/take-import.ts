/** A song URL is evidence of a take, not a way to fetch its original prompt or audio. */
export function sunoSongLink(raw: string): string | null {
  try {
    const u = new URL(raw.trim());
    if (u.protocol !== "https:" || !["suno.com", "www.suno.com"].includes(u.hostname)) return null;
    if (u.username || u.password || !/^\/song\/[^/]+\/?$/.test(u.pathname)) return null;
    return `https://suno.com${u.pathname.replace(/\/$/, "")}`;
  } catch {
    return null;
  }
}

export function alreadyLogged(url: string, takes: Array<{ sunoUrl?: string }>): boolean {
  const song = sunoSongLink(url);
  return Boolean(song && takes.some((t) => t.sunoUrl && sunoSongLink(t.sunoUrl) === song));
}