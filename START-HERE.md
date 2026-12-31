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


<a name="setup"></a>

![Pehli baar setup](guide/4.svg)

**Windows par Chrome aur Claude Desktop** chahiye. Claude mein local MCP tools available hone chahiye. Web chat support nahi hai. Free account par live generation verify nahi hui.

### 1. Chrome mein extension lagayein

- ZIP file par right click karein aur **Extract All** karein. Folder ko permanent jagah rakhein.
- Jis Chrome profile mein aap pehle se login hain usi mein `chrome://extensions` kholein.
- **Developer mode → Load unpacked** par click karein. Sirf **Chrome** folder select karein.
- Chrome ke puzzle icon se **ForMe Browser Agent** pin karein. Icon kholein aur **Copy pairing key** karein.

> [!WARNING]
> Pairing key private rakhein. Paste karte waqt recording pause karein.

### 2. Claude Desktop se connect karein

- Claude Desktop mein **Settings → Desktop app → Extensions → Manage → Advanced settings → Install Extension** kholein. Purane layout mein Settings → Extensions dekhein.
- **ForMe-Browser-Agent.mcpb** select karein. Developer aur permissions check karein. Pairing key extension ke private field mein paste karke Save / Enable karein. Key chat, GitHub ya recording mein kabhi na dikhayein.

### 3. Session shuru karein

ForMe icon kholein. **Existing first** rehne dein. **Start session** dabayein. Connected ka wait karein. Claude Desktop ki nayi chat mein ForMe ka browser tool enable karein.

<details>
<summary><strong>Chrome panel ki tasveer</strong></summary>

![ForMe panel](preview.png)

</details>


<a name="prompt"></a>

![Pehla prompt](guide/5.svg)

### Flow studio · 0.2.0

**Upgrade mein dono parts zaroor update karein.** Pehle session stop karein. Chrome folder ki files usi jagah replace karke extension reload karein. Claude Desktop mein nayi MCPB install karein. Sirf ek ForMe connector enable rakhein. Agar key maange to dobara pair karein. Nayi chat shuru karein.

1. Flow ka sahi project kholein. **Existing first** select karein.
2. Bina baar baar approval ke prompt bhejne ke liye **Automation settings → Auto-send Google Flow prompts** ON karein. Is se Flow credits lag sakte hain.
3. Download ke liye ek baar **Flow studio → Enable verified downloads** karein. Chrome ki permission browser ke downloads par lagu hoti hai.
4. Agar reference chahiye to isi project ki tab par **Flow studio** mein 1–3 images select karein. PNG, JPEG ya WebP ka total 5 MB tak ho. Selection 15 minute ke liye valid hai. Claude chat mein attach ki hui file khud se yahan nahi aati. Image draft banate waqt upload ho sakti hai.
5. Model, video ya image, ratio aur output count Claude ko batayein. Automatic download ke liye ek output rakhein. Project khula rehne dein.

**Example** — sirf tab use karein jab credits lagana manzoor ho.

> ForMe se mera khula Flow project use karo. Meri select ki hui ek reference image se sunrise ki video ka poora prompt likho. Video mode, 16:9 aur ek output rakho. Poora prompt aur reference check karke ek baar generate karo. Nateeja match ho to video download karo. Koi setting na mile to ruk jao.

**Practice** — Open practice tab mein typing aur click ka local demo karein. Is tab ko band karne ke baad hi asli sites use hongi.

**Zaroori baat** — Test page par video download check hua hai. Asli Flow par generation aur download verify nahi hue. Model, reference, prompt ya result ka match na mile to pehle project dekhein. Dobara Generate karne se pehle purani request check karein. Claude ki apni tool permission aur usage limits alag hain.

**Same tab check karein**

```text
ForMe se example.com do baar kholo.
Batao kya dono baar wahi tab use hui?
```

**Google Flow ka demo**

```text
ForMe se Google Flow kholo.
Agar project pehle se khula hai to wahi dikhao.
Available options batao aur Generate se pehle ruk jao.
```


<a name="privacy"></a>

![Tab access aur privacy](guide/6.svg)

**Existing first** mein pehle khuli hui tab use hogi. Agar tab na mile to nayi khulegi.

Tab titles, page ka text aur screenshots Claude ki chat mein ja sakte hain. Orange **!** aaye to ForMe icon khol kar site aur action check karein. Approve ya Deny karein. Pehli baar Chrome bhi site permission pooch sakta hai. 44 seconds ke baad request expire ho jati hai.

<details>
<summary><strong>Kam prompts aur site permissions</strong></summary>

- Automation settings mein **Reconnect when Chrome starts** optional hai. Stop session se reconnect off ho jayega.
- Apni trusted HTTPS site khol kar ForMe → Automation settings → Trust current site dabayein. Is se typing, list selection aur kuch simple buttons par approval kam hoga. Websites text ko khud save ya submit kar sakti hain. Email, bank aur private chats ko trust na karein.
- Ask every time mein Claude ko chat mein batayein ke purani tab use karni hai ya nayi. New tabs only mein sirf current session ki banayi hui tabs use hongi.
- Screenshots ke liye pehle tab focus karwayein, phir us tab par pinned icon khol kar approve karein. Private details screen se hata dein.
- File, password, OTP aur CAPTCHA khud handle karein. Stop session agla kaam rokta hai. Jo action ho chuka hai woh undo nahi hoga.
- Agar site permission hatani ho to Chrome → Extensions → ForMe → Details → Site access mein change karein. Clear trusted sites sirf automation ki list clear karta hai.

</details>


<a name="help"></a>

![Madad aur updates](guide/7.svg)

<details>
<summary><strong>Video recording checklist</strong></summary>

- Demo ke liye private tabs band karein. Key paste karte waqt recording pause karein.
- Pehle Example Domain do baar khol kar same tab dikhayein. Phir ek alag site khol kar new tab dikhayein.
- Google Flow ka live demo pehle khud test karein. Generation se credits lag sakte hain. Trial ke liye sirf prompt type karwayein aur Generate par rukne ko kahein.
- Viewers ko bata dein ke Claude ki Free limits, tools ki availability aur har website ki apni limits apply hoti hain. Web chat mein yeh local tool available nahi hai.
- Masla aaye to [Troubleshooting](README.md#troubleshooting) dekhein.

</details>

[Connection, permissions aur updates ki madad](README.md#troubleshooting)

---
<p align="center">
  <img width="48" src="Chrome/icon128.png" alt="Formify Academy"><br>
  <strong>Formify Academy</strong><br>
  <a href="https://github.com/muhammadshahbazkhansial/ForMe-Browser-Agent/releases/download/v0.2.0/ForMe-Browser-Agent.zip">Download ZIP</a> &nbsp; · &nbsp;
  <a href="https://github.com/muhammadshahbazkhansial/ForMe-Browser-Agent/releases">All releases</a>
</p>
