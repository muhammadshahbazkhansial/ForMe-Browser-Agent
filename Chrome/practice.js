const field = document.querySelector("textarea"),
  button = document.querySelector("button");
button.onclick = () => {
  if (!field.value.trim()) return;
  document.querySelector("output").textContent =
    "Queued locally • " + field.value;
  button.disabled = true;
};
chrome.tabs.getCurrent().then((tab) => {
  chrome.runtime.onMessage.addListener((m, s, respond) => {
    if (s.id !== chrome.runtime.id || m.practiceId !== tab.id) return;
    page(m.args).then(respond, (e) => respond({ error: e.message }));
    return true;
  });
});
