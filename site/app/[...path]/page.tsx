import { readFile } from "node:fs/promises";
import { notFound } from "next/navigation";
import Markdown from "react-markdown";
import gfm from "remark-gfm";
import Link from "next/link";
const pages = {
  "docs/setup": "Setup",
  "docs/rovo": "Ask Qeelnote",
  "docs/ai": "AI & trust",
  privacy: "Privacy",
  terms: "Terms",
  support: "Support",
};
export function generateStaticParams() {
  return Object.keys(pages).map((key) => ({ path: key.split("/") }));
}
export const dynamicParams = false;
export default async function Document({
  params,
}: {
  params: Promise<{ path: string[] }>;
}) {
  const slug = (await params).path.join("/");
  if (!Object.hasOwn(pages, slug)) notFound();
  const text = await readFile("content/" + slug + ".md", "utf8");
  return (
    <main className="document">
      <Link href="/" className="face-Space_Grotesk text-2xl font-bold">
        Qeelnote.
      </Link>
      <nav>
        {Object.entries(pages).map(([path, label]) => (
          <Link
            key={path}
            href={"/" + path}
            aria-current={slug === path ? "page" : undefined}
          >
            {label}
          </Link>
        ))}
      </nav>
      <Markdown remarkPlugins={[gfm]}>
        {text.replace(/^---[\s\S]*?\n---\s*/, "")}
      </Markdown>
    </main>
  );
}
