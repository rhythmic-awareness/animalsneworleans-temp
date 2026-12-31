# ANIMALS New Orleans

Seven-page static website for [ANIMALS New Orleans](https://www.animalsneworleans.com/).

Build with Node.js: npm run build; npm test. To serve the build locally, run npm run dev and open http://localhost:8000. Vercel builds from the repository root and serves public/.

Version 0.9 includes the original ANIMALS logo, red shoe favicon (original A preserved), homepage collage and owner-supplied white shoe photograph, the director’s story and official film link, May 2028 anniversary recut note, authentic Sticker Mule product images with individual links, a 16-still responsive gallery and original white podcast logo. The static HTML is indexable with a sitemap and robots.txt. Website and artwork all rights reserved by their respective owners. The previous holding page is preserved under legacy-holding/ and in Git history.

The contact form posts to a standalone Vercel function. Set the Brevo production credential as a server-only Secret named BREVO_API_KEY in the Vercel project. The verified sender and recipient are fixed to contact@animalsneworleans.com; visitor email is Reply-To. Local tests use only mocked provider responses. Do not commit credentials. The honeypot and bounded per-instance rate limiter provide basic abuse protection without new services; distributed traffic can exceed an individual instance's limit.
