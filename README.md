# Jiayi Hu · Personal website

[Visit the site](https://sawertyy.github.io/Personal_web_page/) · [About](https://sawertyy.github.io/Personal_web_page/#/about) · [Portfolio](https://sawertyy.github.io/Personal_web_page/#/demos) · [Papers](https://sawertyy.github.io/Personal_web_page/#/papers)

Drag the divider on the cover to compare the ASCII and liquid metal renderings of the same butterfly. Scroll down to explore the bilingual site. Music starts only when you choose a track.

The site runs directly from `index.html`. GitHub Pages serves the root of `main` without a build step.

## Live Visitors API

The `#/visitors` globe connects to a Vercel Serverless Function (`api/visitors.js`) backed by private Vercel Blob storage (`visitors/state.json`) to record anonymous, city-level visit counts from Vercel geolocation headers without storing raw IP addresses. If the API is unreachable, the page falls back to local illustrative sample data.

## Credits

- Design based on [xinrui-z.github.io by Xinrui Zhou](https://github.com/xinrui-z/xinrui-z.github.io/tree/5bb3e0acbdc05d1a9ef2c3f73a70c716c255b4b6). See [the reference license](REFERENCE-LICENSE.txt).
- The [MIT notice for drewdi](LICENSE) accompanies the original code used in this project.
- Globe geography from [Natural Earth](https://www.naturalearthdata.com/). Live visitor counts are anonymous city-level aggregates (falling back to illustrative samples offline).
- [Geist Mono](FONT-LICENSE.txt), [IBM Plex Mono, Jersey 15, Pixelify Sans and Silkscreen](fonts/OFL.txt), and [Noto Sans SC and Noto Serif SC](fonts/OFL-Noto-SC.txt) are distributed under the SIL Open Font License.

The software licenses do not cover the résumé, photographs, project materials, research figures, recordings or album artwork. Rights to those materials remain with their respective owners.
