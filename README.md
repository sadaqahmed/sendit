<div align="center">

# SendIt

### Huge files. Free. No signup.

**Private, peer-to-peer file sharing directly between browsers.**

[![Live Site](https://img.shields.io/badge/Live_Site-Open_SendIt-34d399?style=for-the-badge)](https://sadaqahmed.github.io/sendit/)
[![GitHub](https://img.shields.io/badge/GitHub-sadaqahmed%2Fsendit-121926?style=for-the-badge&logo=github)](https://github.com/sadaqahmed/sendit)
[![License](https://img.shields.io/badge/Price-Free_Forever-7aa2ff?style=for-the-badge)](https://sadaqahmed.github.io/sendit/)

[Live Demo](https://sadaqahmed.github.io/sendit/) Â· [How It Works](#how-it-works) Â· [Run Locally](#run-locally) Â· [Founder](#founder)

</div>

---

## Overview

SendIt is a lightweight, mobile-friendly web app for sending files of any size without creating an account or uploading them to a storage server. Files travel directly from the sender's browser to the recipient's browser using WebRTC, with PeerJS providing the connection broker.

## Features

- **No signup** â€” start sending immediately without an account.
- **No file-size limit imposed by SendIt** â€” share documents, photos, videos, and other large files.
- **Direct peer-to-peer transfers** â€” file contents never pass through an upload server.
- **Multiple files** â€” add and send several files in one session.
- **Simple sharing** â€” share a generated link or transfer code through any messaging app.
- **Live progress** â€” follow connection and transfer status in the browser.
- **Responsive interface** â€” use SendIt on phones, tablets, and laptops.

## How It Works

```text
Sender's browser                         Recipient's browser
       â”‚                                          â”‚
       â”œâ”€â”€â”€â”€â”€â”€â”€â”€ PeerJS cloud signaling â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”¤
       â”‚             (connection setup)           â”‚
       â”‚                                          â”‚
       â””â•â•â•â•â•â•â•â•â•â•â•â• WebRTC data channel â•â•â•â•â•â•â•â•â•â”˜
                 (files travel directly)
```

1. Drop files into SendIt or choose them from your device.
2. Select **Create share link**.
3. Send the generated link or code to the recipient.
4. Keep both browser tabs open while the direct transfer completes.
5. The recipient saves each file to their device.

> An internet connection and the PeerJS cloud broker are required to establish the connection. Both devices must remain online during the transfer.

## Run Locally

No build step or package installation is required. Serve the folder with any static HTTP server:

```bash
python -m http.server 8080
```

Then open [http://localhost:8080](http://localhost:8080).

## Tech Stack

- HTML5
- CSS3
- Vanilla JavaScript
- WebRTC
- PeerJS 1.5.4

## Project Structure

```text
sendit/
â”œâ”€â”€ index.html      # App shell and external dependencies
â”œâ”€â”€ styles.css      # Responsive dark interface and animations
â”œâ”€â”€ js/
â”‚   â””â”€â”€ app.js      # UI, PeerJS connections, and file-transfer logic
â””â”€â”€ README.md       # Project documentation
```

## Privacy

SendIt does not upload file contents to an application server. Transfers use a direct WebRTC data channel whenever the network allows it. The PeerJS cloud service is used for peer discovery and connection setup, and the PeerJS library is loaded from a CDN.

## Future Ideas

- **Product:** transfer history, QR-code sharing, and optional password-protected sessions.
- **Engineering:** resumable transfers, automated browser tests, and connection diagnostics.
- **Optimization:** adaptive chunk sizing, transfer compression, and reduced memory usage for very large files.

## Founder

**Sadaq Ahmed** â€” Founder of SendIt.

Connect on GitHub: [@sadaqahmed](https://github.com/sadaqahmed)
