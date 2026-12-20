<p align="center">
  <img src="store-media/icon-128.png" width="96" alt="Photo Trail icon">
</p>

# Photo Trail for Messenger

**Jump from a shared photo to the message where it was sent.** Photo Trail adds a **Show in chat** button to Messenger’s desktop photo viewer so you can read the conversation around a photo without remembering what to search for.

<p align="center">
  <a href="https://github.com/rekusissu/photo-trail-for-messenger/raw/refs/heads/main/downloads/Photo-Trail.zip"><img src="store-media/download.svg" width="334" alt="Download Photo Trail for Chrome and Edge (ZIP)"></a>
</p>

<p align="center">
  <a href="#install-from-github">Installation guide</a> · <a href="https://github.com/rekusissu/photo-trail-for-messenger/raw/refs/heads/main/downloads/Photo-Trail.zip">Direct ZIP download</a> · <a href="#offline-demo">Offline demo</a>
</p>

## See it in action

<p align="center">
  <a href="https://github.com/rekusissu/photo-trail-for-messenger/raw/refs/heads/main/film/Photo-Trail.mp4"><img src="film/preview.gif" width="704" alt="30-second animated demonstration of Photo Trail finding the chat around a sunset photo"></a>
</p>

**[Download the full video with sound](https://github.com/rekusissu/photo-trail-for-messenger/raw/refs/heads/main/film/Photo-Trail.mp4)** (MP4, 30 seconds, 8.2 MB) · [Download captions](https://github.com/rekusissu/photo-trail-for-messenger/raw/refs/heads/main/film/Photo-Trail.srt)

The preview above is silent. The video uses a fictional conversation.

## How to use it

1. Open a conversation on [Messenger](https://www.messenger.com/) or [Facebook Messages](https://www.facebook.com/messages/) in Chrome or Microsoft Edge on desktop.
2. Open **Media** in the conversation details and select a photo.
3. Click **Show in chat** at the top of the viewer. In narrow windows, look near the bottom.

Photo Trail highlights the original message when it finds a match. If several photos were sent together, it may highlight the whole bundle.

**Shortcut** — Hover over a thumbnail and click the arrow in its upper-right corner, or hold **Alt** while clicking the photo.

| Choose a photo | Read the surrounding messages |
| --- | --- |
| ![Arrow on a shared media thumbnail](store-media/screenshot-1-1280x800.png) | ![Original message highlighted in a sample conversation](store-media/screenshot-3-1280x800.png) |

## Install from GitHub

1. [Download Photo Trail](https://github.com/rekusissu/photo-trail-for-messenger/raw/refs/heads/main/downloads/Photo-Trail.zip) and extract the ZIP to a folder you plan to keep.
2. Open `chrome://extensions/` in Chrome or `edge://extensions/` in Edge.
3. Enable **Developer mode** and select **Load unpacked**.
4. Select the [extension](extension/) folder containing [manifest.json](extension/manifest.json).
5. Refresh any open Messenger tabs.

Keep the folder in place while the extension is installed. To update, replace the files in the same folder, reload Photo Trail on the extensions page, and refresh Messenger. No build step is required.

## Offline demo

For the demo, choose **Code → Download ZIP** on GitHub, extract the full repository, and open [Demo.html](Demo.html). The smaller extension ZIP contains only the files needed to install Photo Trail. Choose the sunset photo and click **Show in chat** to discover where it was taken. The demo uses fictional messages and simulates Messenger navigation. It works without a Facebook login.

## How it works

Photo Trail uses the selected photo’s message ID, timestamp, and conversation ID when available. It asks Messenger to open the message, then checks the destination in the current conversation. It can also compare the selected photo with images already loaded in the chat.

Messenger controls which messages are available. Its internal navigation and page layout can change, so direct jumps may fail. Photo Trail cannot restore deleted messages or retrieve history that Messenger cannot load.

| If you see… | Try this |
| --- | --- |
| No button | Refresh Messenger and open the photo from the full conversation. |
| A jump could not be confirmed | Return to the same conversation and try the full photo viewer instead of the thumbnail. |
| **Search by scrolling** | Choose it to start a slower search through the chat. Use **Stop** or **Esc** to cancel. |
| A similar photo or bundle | Check the sender, date, and nearby messages, especially if a photo was shared more than once. |

## Privacy and site access

The [Manifest V3 configuration](extension/manifest.json) lists the Messenger and Facebook messaging pages where Photo Trail runs. Its [content script](extension/trail.js) runs in the page to use Messenger’s navigation controls.

- Photo Trail processes message and attachment IDs, timestamps, page labels, and image URLs locally. It may compare small pixel samples in memory.
- It does not archive chats, send messages, use analytics, or upload your conversations to the developer. Messenger may request older messages and images from Meta when you navigate.
- If you also have **Messenger Photo Jump** installed, Photo Trail may use its visible navigation button as a fallback. That extension operates separately.

## Development

Use a recent Node.js LTS release (20 or newer) and npm. Run these commands from the repository root.

```sh
npm ci
npx playwright install chromium
node test.cjs
node build.cjs
```

[The test suite](test.cjs) loads the extension in Chromium and intercepts requests with simulated conversations. It covers photo matching, bundle navigation, chat changes, cancellation, and the viewer button. [The demo builder](build.cjs) regenerates the demo from [template.html](template.html) and the content script, then checks the sample jumps. These tests do not verify live Messenger compatibility.

## Support Photo Trail

If Photo Trail helped you find a conversation you thought was lost, you can buy me a coffee through PayPal. Your support helps me keep the extension working as Messenger changes. Photo Trail is free to use.

[![Buy me a coffee via PayPal](store-media/coffee.svg)](https://www.paypal.com/qrcodes/p2pqrc/2K57QZLND6WEL)

<details>
<summary>Scan the PayPal QR code</summary>

Scan with your phone and check that the recipient is **Roldan Rexis Lagco Tiu** before sending.

<img src="store-media/paypal-qr.png" width="300" alt="PayPal QR code for Roldan Rexis Lagco Tiu">

</details>

## Reporting a problem

Include your browser version, the extension version, which site you used, and whether you clicked a thumbnail or the full-screen button. Please remove names, private photos, message text, and conversation URLs from any screenshots.

Photo Trail is an independent project and is not affiliated with or endorsed by Meta.

