# North Pole Snap — Christmas Digital Photobooth

A browser-based **Christmas Digital Photobooth** with real-time AR face filters, multi-shot countdown capture, and a customizable **Photo Strip & Border Studio**. Built with vanilla HTML, CSS, JavaScript, HTML5 Canvas, and MediaPipe FaceMesh—no backend required.

## Features

- **Real-Time AR Christmas Filters**: Powered by MediaPipe FaceMesh to track head tilt and face proportions live:
  - **Santa Claus** (Hat, pom-pom, mustache & fluffy beard)
  - **Rudolph** (Antlers & glowing red nose)
  - **North Pole Elf** (Pointy ears & jingle-bell hat)
  - **Snow Queen** (Frosted ice crown)
  - **Ho-Ho Shades** (Candy-cane party sunglasses)
- **Flexible Input Modes**: Use your live **Webcam**, **Upload a Photo**, or test filters immediately with the built-in **Demo Portrait** (with drag-to-reposition support).
- **Classic Photobooth Capture**:
  - Choose between a **3-Photo** or **4-Photo** vertical strip.
  - Snap slots individually or trigger an **Auto-Burst** sequence with a 3-2-1 countdown, screen flash, and synthesized shutter audio.
  - Retake any individual slot without losing the rest of your strip.
- **Photo Strip & Border Studio**:
  - **6 Paper Themes**: *Classic Cream, Candy Cane, Evergreen, Festive Red, Kraft Paper,* and *Starry Night*.
  - **6 Decorative Edge Borders**: *Fairy Lights, Holly & Berries, Gold Filigree, Frosted Flakes, Cookie & Candy,* and *Clean Classic*.
  - **Custom Stickers & Caption**: Click to stamp holiday stickers anywhere on the strip, edit the footer message, toggle the date stamp, and download as a high-resolution **PNG**.
- **100% Private & Client-Side**: All camera processing and photo rendering happen locally in your browser. No images are ever uploaded to a server.

## Project Structure

- `index.html` — Main application markup & MediaPipe CDN scripts
- `style.css` — Responsive UI styling & layout
- `app.js` — Webcam/FaceMesh tracking, AR canvas rendering & strip studio logic
- `README.md` — Project documentation

## Getting Started

Because browsers require a secure context (`localhost` or `https://`) to access your webcam, run the project using any lightweight local server:

- **Using Python**: `python -m http.server 8000`
- **Using Node.js**: `npx serve .`

Then open `http://localhost:8000` in your browser.

## Tech Stack

- **HTML5 Canvas API** — Real-time video compositing, AR prop drawing, snow particles, and strip export
- **MediaPipe FaceMesh** — 468-point facial landmark detection
- **Web Audio API** — Synthesized countdown chimes and camera shutter sound effects
- **Vanilla CSS3 & JavaScript (ES6+)** — Zero build step or framework overhead
