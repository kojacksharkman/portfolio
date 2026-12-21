# Houssam El Mossaid Idrissi · Software Engineer

**[Visit the live portfolio](https://portfolio-eight-gamma-tvjx8ra1qv.vercel.app/)**

[![Many worlds within one mind. Three overlapping windows illustrate the portfolio’s visual theme.](assets/portfolio-preview.png)](https://portfolio-eight-gamma-tvjx8ra1qv.vercel.app/)

What happens between an earthquake alert and a rescue team taking a task? How does a server turn a stream of bytes into a web page? I built this portfolio to show how the systems behind those interactions work and where I contributed.

## Explore the projects

| Project | What you can explore | My contribution |
| --- | --- | --- |
| [GeoDispatch](https://portfolio-eight-gamma-tvjx8ra1qv.vercel.app/#projects/geodispatch) | An earthquake response prototype that maps affected areas and helps operators coordinate rescue tasks. | Service monitoring, centralized logs, health checks, database recovery and HTTPS deployment. |
| [Webserv](https://portfolio-eight-gamma-tvjx8ra1qv.vercel.app/#projects/webserv) | How a C++98 web server reads an HTTP/1.1 request across multiple network reads and sends a response. | Incremental request parsing, payload validation and response formatting. |
| [ft_irc](https://portfolio-eight-gamma-tvjx8ra1qv.vercel.app/#projects/ft-irc) | How a chat bot answers requests in public channels and private conversations. | Bot commands, message routing and media recommendations by genre. |
| [Inception](https://portfolio-eight-gamma-tvjx8ra1qv.vercel.app/#projects/inception) | How Nginx, WordPress and MariaDB serve a website from separate containers. | Built and configured the full stack, including TLS, private networking and persistent storage. |

Choose **Watch story** for a short narrated scenario with captions, or **See how it works** for a component walkthrough. In **Inspect in 3D**, rotate the model and select a part to learn what it does and why it matters.

The portfolio supports keyboard navigation, touch controls and reduced motion. With JavaScript disabled, visitors can still read project summaries and reach the contact links.

## Technology

- **Interface** — HTML, CSS and JavaScript, with Canvas for animation and Lenis for scrolling.
- **3D models** — Three.js, loaded when a visitor opens the interactive viewer.
- **Build and hosting** — Vite and Vercel.
- **Contact form** — A Vercel function, Supabase and Cloudflare Turnstile.

## Run locally

Use Node.js 22.12 or newer and npm.

```sh
git clone https://github.com/kojacksharkman/portfolio.git
cd portfolio
npm ci
npm run dev
```

Open the URL printed by Vite, usually [localhost:5173](http://localhost:5173/). The public portfolio runs without credentials. The optional contact form requires [separate service configuration](supabase/SETUP.md).

Run `npm run lint` and `npm test` to check the code. Use `npm run build` to generate `dist/` and `npm run preview` to preview the static build.

## Credits and licensing

[Three.js](https://github.com/mrdoob/three.js) and [Lenis](https://github.com/darkroomengineering/lenis) are MIT-licensed. The Archivo typeface is distributed under the [SIL Open Font License](assets/archivo-OFL.txt).
