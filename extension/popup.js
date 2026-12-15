document.querySelector("button").onclick = async () => {
  const output = document.querySelector("#message");
  try {
    const [tab] = await chrome.tabs.query({
      active: true,
      currentWindow: true,
    });
    if (
      !["http://localhost:3000", "http://127.0.0.1:3000"].includes(
        new URL(tab.url).origin,
      )
    )
      throw Error();
    const [r] = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: () => {
        const field = [...document.querySelectorAll("input[data-guide]")].find(
          (el) => !el.validity.valid,
        );
        if (!field) return "No empty fields • रिकामे रकाने नाहीत";
        field.focus();
        field.scrollIntoView({ block: "center" });
        return field.dataset.guide;
      },
    });
    output.textContent = r.result;
  } catch {
    output.textContent = "Open http://localhost:3000 first.";
  }
};
