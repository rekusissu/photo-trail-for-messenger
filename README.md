<p align="center">
  <img src="store-media/icon-128.png" width="96" alt="Photo Trail icon">
</p>

# Photo Trail for Messenger

**Jump from a shared photo to the message where it was sent.** Photo Trail adds a **Show in chat** button to Messenger’s desktop photo viewer so you can read the conversation around a photo without remembering what to search for.

[Watch the 30-second explainer](film/Photo-Trail.mp4) · [Download captions](film/Photo-Trail.srt) · [Try the offline demo](#offline-demo)

![Show in chat in a simulated Messenger photo viewer](store-media/screenshot-2-1280x800.png)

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

1. Choose **Code → Download ZIP** on this repository and extract the archive. You can also clone the repository.
2. Open `chrome://extensions/` in Chrome or `edge://extensions/` in Edge.
3. Enable **Developer mode** and select **Load unpacked**.
4. Select the [extension](extension/) folder containing [manifest.json](extension/manifest.json).
5. Refresh any open Messenger tabs.

Keep the folder in place while the extension is installed. To update, replace the files in the same folder, reload Photo Trail on the extensions page, and refresh Messenger. No build step is required.

## Offline demo

Open [Demo.html](Demo.html) locally after downloading the repository. Choose the sunset photo and click **Show in chat** to discover where it was taken. The demo uses fictional messages and simulates Messenger navigation. It works without a Facebook login.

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

