import { getJournalPosts } from "@/lib/content";
import { getInstagramPosts } from "@/lib/instagram";

// True only when the journal has something to show. Menus, footers, the
// homepage card and the sitemap all use this, so an empty journal is
// hidden everywhere and comes back by itself when posts return.
export async function hasJournalPosts(): Promise<boolean> {
  const [posts, instagram] = await Promise.all([getJournalPosts(), getInstagramPosts()]);
  return posts.length > 0 || instagram.length > 0;
}
