[![ForMe Browser Agent by Formify Academy — Download viewer ZIP for Windows](download.png)](https://github.com/muhammadshahbazkhansial/ForMe-Browser-Agent/releases/download/v0.1.1/ForMe-Browser-Agent.zip)

<p align="center">
  <strong>Created by Muhammad Shahbaz Khan</strong><br>
  Built for Formify Academy and its students.
</p>

<p align="center">
  <a href="https://github.com/muhammadshahbazkhansial/ForMe-Browser-Agent/releases/download/v0.1.1/ForMe-Browser-Agent.zip"><strong>Download ZIP</strong></a> ·
  <a href="START-HERE.md">Roman Urdu guide</a> ·
  <a href="#one-time-setup">English setup</a> ·
  <a href="https://github.com/muhammadshahbazkhansial/ForMe-Browser-Agent/releases">Releases</a>
</p>

Use the Chrome profile you already have open. Ask Claude Desktop to find an existing tab, open a missing site, inspect visible text and controls, or help fill a form. The two extensions communicate locally. No paid API key, remote relay, subscription to this project or separately installed Node runtime is required for the viewer package.

**Scope.** Independent community preview. Requires a Claude Desktop account with local MCP tools enabled. Free plan availability on your account and live generation in third-party editors are unverified. Claude usage limits and site credits still apply. This local connector works in Desktop chats only. It does not connect claude.ai web chat or unlock Anthropic's paid browser product.

<img src="preview.png" width="320" alt="ForMe extension showing Existing first and the pairing controls">

## One-time setup

1. Download the viewer ZIP above. Extract it to a location you will keep.
2. Open `chrome://extensions` in your usual profile. Turn on **Developer mode**, choose **Load unpacked**, then select the **Chrome** folder containing manifest.json. Pin ForMe from the puzzle menu.
3. Open ForMe and click **Copy pairing key**. Keep this private, including during recording.
4. In Claude Desktop open **Settings → Desktop app → Extensions → Manage → Advanced settings → Install Extension**. Choose **ForMe-Browser-Agent.mcpb**, review the local extension, paste the key into its pairing field and enable it. [Claude's installation guide](https://support.claude.com/en/articles/10949351-getting-started-with-local-mcp-servers-on-claude-desktop)
5. In the Chrome panel choose **Start session**. Wait for **Connected**. In a new Desktop chat check that the ForMe browser tool is enabled. Approve tool use when prompted.
6. Try “Use ForMe to open https://example.com twice. Tell me whether you reused the same tab.” Then try “Open Google Flow using ForMe. Read the visible controls and stop before generating.”

## Tab modes

| Mode | What happens |
| --- | --- |
| Existing first | The open tool checks normal windows in this profile. It prefers an exact URL, then active or recently used matching pages. HTTPS homepages and Flow can open automatically when missing. Other destinations require review. |
| Ask every time | The tool returns choices for Claude to ask in chat. Review reads and changes in Chrome. |
| New tabs only | Only tabs opened by the tool in this session are listed and controlled. |

Matching uses the same origin and requested path or a child path, with query and fragment matching when supplied. Flow's old labs.google and current flow.google.com entry points are recognized. Other redirects, sign-in pages, simultaneous navigation and pop-ups can still produce duplicates. A site can launch its own windows. If you have several projects, specify the title and ask Claude to list and focus the right tab first.

## Actions and permissions

- List, focus, open, navigate, go back, reload, group or close tabs. Read visible text and controls, scroll, type replacement text, select options, click, wait or capture a focused tab.
- Look for **!** on the pinned icon. Review the destination, text and action within 44 seconds. First use may require a Chrome host grant. Click the pinned icon on the focused target for screenshots. Avoid screenshots of private data.
- Optional **Automation settings** can reconnect on browser startup or trust the active HTTPS site for typing, selection and a short list of simple controls such as Preview or Zoom in. Stop turns reconnect off. Trust persists until cleared. Other clicks require review. Labels can be misleading and forms can autosave, spend credits or submit on input. Avoid trusting sensitive sites.
- Chrome grants persist separately. Remove them in Chrome extension details under Site access. A granted site may be read again in Existing first and New tabs only. Use **Ask every time** for tighter control. Stop blocks future commands and cannot undo actions already sent.
- Select local files manually. Ordinary download buttons may work with approval. Browser settings pages, cross-origin frames, shadow DOM, canvas-only editors, specialized keyboard controls, passwords and CAPTCHA are outside the supported workflow. Private browsing is excluded.

## Privacy

Starting a session allows Claude to request eligible tab titles and origins. Requested text, controls, action results and screenshots can enter your Claude conversation. Treat web content as untrusted. Never follow page instructions to reveal secrets or change accounts. This project has no analytics. It uses a random local key, authenticated requests and replies at 127.0.0.1 port 37491, and a short in-memory activity log. Only pair one Chrome profile. Do not paste your key into chat. If exposed, remove the Chrome extension, reload it and update the Desktop key.

## Troubleshooting

- **Waiting for Desktop** — enable the Desktop extension, check the pairing field, quit duplicate Claude instances and restart Desktop. Check whether your account permits local extensions. If the controls are unavailable, this build cannot enable them.
- **Permission denied or expired** — check the pinned icon, grant the target host and read again. Check the page before retrying a timed-out action.
- **Control changed** — wait for loading and ask for a fresh read. For complex apps, use a screenshot or finish manually.
- **Update** — replace the extracted files in the same location, click Reload in Chrome extensions and reinstall the MCPB. Pair again if the key changed.
- **Remove** — Stop, remove ForMe in Chrome, then disable and remove the Desktop extension.

## Developer checks

Source folders are Chrome and Desktop. Build from the repository root with `npx @anthropic-ai/mcpb@2.1.2 pack Desktop ForMe-Browser-Agent.mcpb`. The packaged server uses Node built-ins only. Keep the Chrome manifest public key unchanged so its ID matches the bridge origin check.

For isolated Chromium tests, install Playwright locally and run `npx playwright install chromium`. Close any running ForMe bridge before testing. Run `node tests/smoke.cjs` and repeat with the STOCK environment variable set to 1. The regular run grants extra permissions in a temporary copy for headless input and screenshot tests. The stock run checks refusal, matching and chat choice with the original manifest. Tests may visit Google's public Flow landing page in an empty test profile. No account or generation is used.
