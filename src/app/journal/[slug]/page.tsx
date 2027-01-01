import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { PortableText } from "@portabletext/react";
import { getJournalPost } from "@/lib/content";
import SiteHeader from "../../SiteHeader";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = await getJournalPost(slug);
  if (!post) return { title: "Journal — Positive Print & Promotion" };
  return {
    title: `${post.title} — Positive Print & Promotion`,
    description: post.excerpt,
  };
}

export const revalidate = 300;

function formatDate(iso: string) {
  try {
    return new Date(iso).toLocaleDateString("en-ZA", { day: "numeric", month: "long", year: "numeric" });
  } catch {
    return "";
  }
}

export default async function JournalPostPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = await getJournalPost(slug);
  if (!post) notFound();

  return (
    <>
      <SiteHeader />

      <header className="cat-hero">
        <div className="wrap">
          <span className="hero-tag">{formatDate(post.publishedAt)}</span>
          <h1 className="display">{post.title}</h1>
          {post.excerpt && <p className="hero-sub">{post.excerpt}</p>}
        </div>
      </header>

      <section className="section">
        <div className="wrap" style={{ maxWidth: "760px" }}>
          {post.coverImageUrl && (
            <div style={{ position: "relative", width: "100%", aspectRatio: "16/9", borderRadius: "12px", overflow: "hidden", marginBottom: "2rem" }}>
              <Image
                src={post.coverImageUrl}
                alt={post.title}
                fill
                sizes="(max-width: 760px) 100vw, 760px"
                style={{ objectFit: "cover" }}
              />
            </div>
          )}
          {post.body && <PortableText value={post.body} />}
          <p style={{ marginTop: "3rem" }}>
            <a href="/journal">← Back to the journal</a>
          </p>
        </div>
      </section>

      <footer>
        <div className="wrap">
          <span>© 2026 Positive Print &amp; Promotion</span>
          <span>Studio journal</span>
        </div>
      </footer>
    </>
  );
}
