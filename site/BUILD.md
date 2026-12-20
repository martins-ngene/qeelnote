# Website build

Run `npm ci`, then `npm run dev` from site. Run `npm run build` to generate the Cloudflare Pages directory `out/`. Set the Pages root to site and the output directory to out.

Set NEXT_PUBLIC_INSTALL_URL to the approved installation URL and NEXT_PUBLIC_DEMO_EMBED_URL to the video player embed URL before the build. Without these values the install links open the setup guide and the walkthrough remains visible without a video.

Only the six public content routes are exported. The submission copy is excluded.
