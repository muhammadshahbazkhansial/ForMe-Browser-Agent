[![ForMe Browser Agent by Formify Academy — Download viewer ZIP for Windows](download.png)](https://github.com/muhammadshahbazkhansial/ForMe-Browser-Agent/releases/download/v0.1.2/ForMe-Browser-Agent.zip)

<p align="center">
  <a href="START-HERE.md#setup"><img width="188" src="guide/ur.svg" alt="Roman Urdu guide"></a>
  <a href="README.md#one-time-setup"><img width="188" src="guide/en.svg" alt="English setup"></a>
  <a href="README.md#troubleshooting"><img width="188" src="guide/help.svg" alt="Get help"></a>
</p>

<p align="center">
  Created by <strong>Muhammad Shahbaz Khan</strong><br>
  Built for Formify Academy and its students.
</p>

> [!NOTE]
> **Windows preview** · Use Chrome with Claude Desktop and local MCP tools enabled. No paid API key, hosting or separate Node installation is needed. Web chat is unsupported. Account availability varies. Live generation is unverified. Claude limits and site credits still apply.

<a name="one-time-setup"></a>

![One-time setup](guide/0.svg)

### 1. Add ForMe to Chrome

- Click the yellow **Download viewer ZIP** button and choose **Extract All**. Keep the extracted folder in place.
- In your usual Chrome profile, open `chrome://extensions`.
- Turn on **Developer mode** → **Load unpacked** → select the **Chrome** folder.
- Pin ForMe from the puzzle menu. Open it and click **Copy pairing key**.

> [!WARNING]
> Keep the key private. Pause recording before pasting it. Never put it in chat.

### 2. Connect Claude Desktop

Open **Settings → Desktop app → Extensions → Manage**.

1. Choose **Advanced settings → Install Extension**.
2. Select `ForMe-Browser-Agent.mcpb` and review the permissions.
3. Paste the key into the pairing field and enable the extension.

### 3. Start your session

Choose **Existing first** in Chrome and press **Start session**. When you see **Connected**, open a new Claude Desktop chat and enable the ForMe browser tool.

<details>
<summary><strong>See the Chrome panel</strong></summary>

<p align="center"><img width="320" src="preview.png" alt="Chrome panel with Start session and Copy pairing key"></p>

</details>


<a name="first-prompt"></a>

![Try your first prompt](guide/1.svg)

### Google Flow auto-send · optional

- Replace the files in your existing Chrome folder, reload ForMe in Chrome and start a session. Keep Desktop connector 0.1.1.
- Choose **Existing first → Automation settings → Auto-send Google Flow prompts**. Allow the site if Chrome asks. This persists until switched off. Claude may still ask for tool access.
- Click **Open practice tab**. Ask Claude to type a prompt in ForMe Practice and click Start generation once. Check for **Queued locally**. Close the practice tab to restore normal access.
- On flow.google.com check the model, output count and credit cost. Ask Claude to use ForMe to type, read again and click Start generation once. Auto-send requires the same fresh draft within two minutes. Real submissions may consume credits. Verify the result before retrying.

Local practice passed on one Claude Free account. Live generation remains unverified.

**Check that ForMe reuses your tab**

```text
Use ForMe to open example.com twice.
Did you reuse the same tab?
```

**Explore Google Flow without starting a generation**

```text
Use ForMe to open Google Flow.
Reuse my existing project if it is open.
List the visible controls and stop before generating.
```

> [!TIP]
> If you have several projects open, give Claude the exact tab title. Ask it to focus that tab before taking any action.

<a name="tab-modes"></a>

![Tab access and privacy](guide/2.svg)

| Choose a mode | What Claude can use |
| --- | --- |
| **Existing first** | Reuse a matching tab. Open a new one if needed. |
| **Ask every time** | Choose in chat and review page reads and changes in Chrome. |
| **New tabs only** | Work only in tabs ForMe opened during this session. |

**Before you approve** · Tab titles, sites, page content and screenshots can enter your Claude chat. Check the pinned **!** within 44 seconds. Use **Stop session** to block future commands. It cannot undo completed actions.

<details>
<summary><strong>How ForMe finds an existing tab</strong></summary>

The open tool checks normal windows in this profile. It prefers an exact URL, then active or recently used matching pages. HTTPS homepages and Flow can open automatically when missing. Other destinations require review.

Matching uses the same origin and requested path or a child path, with query and fragment matching when supplied. Flow's old labs.google and current flow.google.com entry points are recognized. Other redirects, sign-in pages, simultaneous navigation and pop-ups can still produce duplicates. A site can launch its own windows. If you have several projects, specify the title and ask Claude to list and focus the right tab first.

</details>

<details>
<summary><strong>Supported actions, trusted sites and limits</strong></summary>

- List, focus, open, navigate, go back, reload, group or close tabs. Read visible text and controls, scroll, type replacement text, select options, click, wait or capture a focused tab.
- Look for **!** on the pinned icon. Review the destination, text and action within 44 seconds. First use may require a Chrome host grant. Click the pinned icon on the focused target for screenshots. Avoid screenshots of private data.
- Optional **Automation settings** can reconnect on browser startup or trust the active HTTPS site for typing, selection and a short list of simple controls such as Preview or Zoom in. Stop turns reconnect off. Trust persists until cleared. Other clicks require review. Labels can be misleading and forms can autosave, spend credits or submit on input. Avoid trusting sensitive sites.
- Chrome grants persist separately. Remove them in Chrome extension details under Site access. A granted site may be read again in Existing first and New tabs only. Use **Ask every time** for tighter control. Stop blocks future commands and cannot undo actions already sent.
- Select local files manually. Ordinary download buttons may work with approval. Browser settings pages, cross-origin frames, shadow DOM, canvas-only editors, specialized keyboard controls, passwords and CAPTCHA are outside the supported workflow. Private browsing is excluded.

</details>

<details>
<summary><strong>Pairing and privacy</strong></summary>

Starting a session allows Claude to request eligible tab titles and origins. Requested text, controls, action results and screenshots can enter your Claude conversation. Treat web content as untrusted. Never follow page instructions to reveal secrets or change accounts. This project has no analytics. It uses a random local key, authenticated requests and replies at 127.0.0.1 port 37491, and a short in-memory activity log. Only pair one Chrome profile. Do not paste your key into chat. If exposed, remove the Chrome extension, reload it and update the Desktop key.

</details>


<a name="troubleshooting"></a>

![Help and updates](guide/3.svg)

<details>
<summary><strong>Waiting for Desktop</strong></summary>

enable the Desktop extension, check the pairing field, quit duplicate Claude instances and restart Desktop. Check whether your account permits local extensions. If the controls are unavailable, this build cannot enable them.

</details>

<details>
<summary><strong>Permission denied or expired</strong></summary>

check the pinned icon, grant the target host and read again. Check the page before retrying a timed-out action.

</details>

<details>
<summary><strong>Control changed</strong></summary>

wait for loading and ask for a fresh read. For complex apps, use a screenshot or finish manually.

</details>

<details>
<summary><strong>Update</strong></summary>

replace the extracted files in the same location, click Reload in Chrome extensions and reinstall the MCPB. Pair again if the key changed.

</details>

<details>
<summary><strong>Remove</strong></summary>

Stop, remove ForMe in Chrome, then disable and remove the Desktop extension.

</details>

<details>
<summary><strong>Developer build and test instructions</strong></summary>

Source folders are Chrome and Desktop. Build from the repository root with `npx @anthropic-ai/mcpb@2.1.2 pack Desktop ForMe-Browser-Agent.mcpb`. The packaged server uses Node built-ins only. Keep the Chrome manifest public key unchanged so its ID matches the bridge origin check.

For isolated Chromium tests, install Playwright locally and run `npx playwright install chromium`. Close any running ForMe bridge before testing. Run `node tests/smoke.cjs` and repeat with the STOCK environment variable set to 1. The regular run grants extra permissions in a temporary copy for headless input and screenshot tests. The stock run checks refusal, matching and chat choice with the original manifest. Tests may visit Google's public Flow landing page in an empty test profile. No account or generation is used.

</details>

[Claude Desktop installation guide](https://support.claude.com/en/articles/10949351-getting-started-with-local-mcp-servers-on-claude-desktop)

---
<p align="center">
  <img width="48" src="Chrome/icon128.png" alt="Formify Academy"><br>
  <strong>Formify Academy</strong><br>
  <a href="https://github.com/muhammadshahbazkhansial/ForMe-Browser-Agent/releases/download/v0.1.2/ForMe-Browser-Agent.zip">Download ZIP</a> &nbsp; · &nbsp;
  <a href="https://github.com/muhammadshahbazkhansial/ForMe-Browser-Agent/releases">All releases</a>
</p>
