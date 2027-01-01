import { getSiteSettings } from "@/lib/content";
import { hasJournalPosts } from "@/lib/journal";
import { whatsappLink } from "@/lib/contact-links";
import HeaderBar from "./HeaderBar";

// One header for every page, so the menu can't drift apart between them.
export default async function SiteHeader() {
  const [settings, showJournal] = await Promise.all([getSiteSettings(), hasJournalPosts()]);
  return <HeaderBar showJournal={showJournal} whatsappHref={whatsappLink(settings.phone)} />;
}
