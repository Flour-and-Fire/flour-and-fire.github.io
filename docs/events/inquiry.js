(() => {
  const form = document.getElementById("event-inquiry");
  const submit = document.getElementById("inquiry-submit");
  const status = document.getElementById("inquiry-status");
  const copy = document.getElementById("inquiry-copy");
  const recipient = document.querySelector(".contact-address");
  const endpoint = form.dataset.formspree;
  const direct = /^https:\/\/formspree\.io\/f\/[a-z0-9]+$/i.test(endpoint);

  if (direct) {
    submit.textContent = "Send inquiry";
    document.getElementById("inquiry-delivery").textContent = "We’ll reply by email about availability and the details of your event.";
  }

  const fields = [
    ["event_type", "Request"], ["location", "City or venue"], ["date", "Event date"],
    ["guests", "Estimated guests"], ["name", "Name"], ["email", "Reply email"],
    ["organization", "Organization"], ["message", "Additional details"]
  ];

  function prepareDraft(data) {
    const body = fields.map(([key, label]) => {
      const value = data.get(key)?.trim();
      return value ? label + ": " + value : "";
    }).filter(Boolean).join("\r\n");
    const subject = "Flour & Fire event inquiry — " + data.get("event_type");
    copy.querySelector("textarea").value = subject + "\r\n\r\n" + body;
    return recipient.href + "?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(body);
  }

  form.addEventListener("input", () => {
    status.textContent = "";
    copy.hidden = true;
    copy.open = false;
  });

  form.addEventListener("submit", async event => {
    event.preventDefault();
    if (submit.disabled) return;
    const data = new FormData(form);
    for (const [key, value] of [...data]) {
      if (typeof value === "string" && !value.trim()) data.delete(key);
    }
    const draft = prepareDraft(data);
    if (!direct) {
      status.textContent = "Send the draft in your email app. If it didn’t open, copy the details below and email them to " + recipient.textContent + ".";
      copy.hidden = false;
      window.location.href = draft;
      return;
    }

    submit.disabled = true;
    const groups = form.querySelectorAll("fieldset");
    for (const group of groups) group.disabled = true;
    status.textContent = "Sending your inquiry…";
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 25000);
    try {
      const response = await fetch(endpoint, {
        method: "POST", headers: { Accept: "application/json" }, body: data, signal: controller.signal
      });
      if (!response.ok) throw new Error("Submission unsuccessful");
      status.textContent = "Thanks for reaching out. We received your inquiry and will reply by email.";
      copy.hidden = true;
      form.reset();
    } catch {
      const email = document.createElement("a");
      email.href = draft;
      email.textContent = "Open an email draft";
      status.replaceChildren("We couldn’t confirm receipt. ", email, " to send your details directly.");
      copy.hidden = false;
    } finally {
      window.clearTimeout(timeout);
      for (const group of groups) group.disabled = false;
      submit.disabled = false;
    }
  });
})();
