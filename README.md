[![ForMe Browser Agent by Formify Academy — Download viewer ZIP for Windows](download.png)](https://github.com/muhammadshahbazkhansial/ForMe-Browser-Agent/releases/download/v0.2.0/ForMe-Browser-Agent.zip)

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

### Flow studio · Windows preview

**Update both components to 0.2.0.** Stop ForMe, replace your Chrome folder in place and click Reload on chrome://extensions. Install the included MCPB through Claude Desktop, enable just one ForMe connector, pair if prompted and start a new chat. Older connectors lack the new Flow commands.

1. Open the intended project at flow.google.com. Choose **Existing first**. To delegate prompt submission on this domain, enable **Automation settings → Auto-send Google Flow prompts** once. This persists until turned off and lets Claude use your Flow credits. Keep it off for manual review.
2. To request automatic saving, choose **Flow studio → Enable verified downloads**. This optional Chrome permission gives access to browser downloads. The code tracks the requested result by URL or download ID. Revoke the permission from Chrome when no longer needed.
3. For reference images, open **Flow studio** on the target project and pick up to three PNG, JPEG or WebP files totaling at most 5 MB. They stay in Chrome session storage until preparation succeeds, you clear them or stop the session. Selection is valid for 15 minutes in that exact tab and URL. The extension transfers the files to the page when preparing. They can be uploaded before the final Generate step. Files attached in Claude chat are not automatically shared with this connector.
4. Tell Claude what to make, whether to submit or just prepare, which model and settings you want and whether to save the result. Keep the project open. For automatic saving choose one output.

**Example for a live project** · This can use credits.

> Use ForMe in my open Flow project. Use the one image I selected as an ingredient. Write a complete prompt for a slow sunrise over the lake. Choose video, 16:9 and one output. Verify the full prompt and reference, submit once, check the result and download the matching video. If a setting is unavailable, stop and explain.

**How it works**

- The browser tool calls flow_prepare to set the visible mode, check requested controls and compare the editor text with the full draft. It checks for visible attachment previews. It cannot guarantee the model understood the instructions or that the server accepted every asset.
- Claude compares the returned text with the request. Only flow_submit can use the recognized generation button. It requires the original draft token, full text and unchanged project, settings and references within five minutes. A click means submission was attempted.
- flow_status looks for one new loaded image or playable video with matching prompt metadata. With auto-send enabled, the extension also checks in the background for up to ten minutes while the session stays active. It can save supported direct Google media links and downloadable blob files. A verified download requires Chrome to report a completed file, nonzero bytes and the expected MIME category. Check Chrome Downloads if a save dialog appears.
- If the UI uses different labels, hides the prompt metadata, streams video without a downloadable link or shows multiple matches, automation can stop. Verify the project before retrying. Do not resubmit an uncertain job. Stop cannot undo a request already dispatched.

**Testing** · The previous version ran a Claude Free local practice task. Version 0.2.0 was tested with simulated Flow controls and a sample WebM in isolated Chromium. No real Flow generation, credit consumption or live download was tested. The practice page exercises basic typing and clicking only. Close it before normal browser use.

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
- Select local reference files manually in Flow studio. The upload command supports visible compatible file inputs on HTTPS pages with review. Hover, keyboard and drag events may be ignored by sites requiring native input. Ordinary download buttons may work with approval. Browser settings pages, cross-origin frames, shadow DOM, canvas-only editors, specialized keyboard controls, passwords and CAPTCHA are outside the supported workflow. Private browsing is excluded.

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
  <a href="https://github.com/muhammadshahbazkhansial/ForMe-Browser-Agent/releases/download/v0.2.0/ForMe-Browser-Agent.zip">Download ZIP</a> &nbsp; · &nbsp;
  <a href="https://github.com/muhammadshahbazkhansial/ForMe-Browser-Agent/releases">All releases</a>
</p>
