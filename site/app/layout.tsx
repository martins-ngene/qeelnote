import "@fontsource-variable/dm-sans/index.css";
import "@fontsource-variable/space-grotesk/index.css";
import "@fontsource-variable/figtree/index.css";
import "@fontsource-variable/inter/index.css";
import "./globals.css";

export const metadata = { title: "Qeelnote · Decision memory" };

export default function Layout({ children }: {children: React.ReactNode}) {
  return <html lang="en"><body>{children}</body></html>;
}
