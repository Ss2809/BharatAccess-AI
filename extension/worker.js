chrome.runtime.onInstalled.addListener(({ reason }) => {
  if (reason === "install") chrome.runtime.openOptionsPage();
});
// Keep registrations in step with access revoked through Chrome settings.
chrome.permissions.onRemoved.addListener(async () => {
  for (const reg of await chrome.scripting.getRegisteredContentScripts()) {
    if (
      reg.id.startsWith("ba-") &&
      !(await chrome.permissions.contains({ origins: reg.matches }))
    ) {
      await chrome.scripting.unregisterContentScripts({ ids: [reg.id] });
    }
  }
});
