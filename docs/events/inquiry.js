(() => {
  // The form's native POST also works if the CDN is unavailable.
  if (typeof window.formspree !== "function") return;

  const form = document.getElementById("event-inquiry");
  const submit = document.getElementById("inquiry-submit");
  const status = document.getElementById("inquiry-status");
  const feedback = document.getElementById("inquiry-feedback");
  const copy = document.getElementById("inquiry-copy");
  const recipient = document.querySelector(".contact-address");
  const groups = form.querySelectorAll("fieldset");
  let slowRequest;

  const fields = [
    ["event_type", "Request"], ["location", "City or venue"], ["date", "Event date"],
    ["guests", "Estimated guests"], ["name", "Name"], ["email", "Reply email"],
    ["organization", "Organization"], ["message", "Additional details"]
  ];

  function showEmailOption(message) {
    const data = new FormData(form);
    const body = fields.map(([key, label]) => {
      const value = data.get(key)?.trim();
      return value ? label + ": " + value : "";
    }).filter(Boolean).join("\r\n");
    const subject = "Flour & Fire event inquiry — " + data.get("event_type");
    copy.querySelector("textarea").value = subject + "\r\n\r\n" + body;
    const email = document.createElement("a");
    email.href = recipient.href + "?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(body);
    email.textContent = "Open an email draft";
    feedback.replaceChildren(message, " ", email, " to send your details directly.");
    copy.hidden = false;
  }

  function clearFeedback() {
    feedback.textContent = "";
    copy.hidden = true;
    copy.open = false;
    copy.querySelector("textarea").value = "";
  }

  form.addEventListener("input", event => {
    clearFeedback();
    for (const notice of status.querySelectorAll("[data-fs-active]")) notice.removeAttribute("data-fs-active");
    const field = event.target;
    if (field.hasAttribute("aria-invalid")) {
      for (const control of form.querySelectorAll('[name="' + field.name + '"]')) control.removeAttribute("aria-invalid");
      form.querySelector('[data-fs-error="' + field.name + '"]').removeAttribute("data-fs-active");
    }
  });

  function finishRequest() {
    window.clearTimeout(slowRequest);
    for (const group of groups) group.inert = false;
    clearFeedback();
  }

  window.formspree("initForm", {
    formElement: form,
    formId: new URL(form.action).pathname.split("/").pop(),
    useDefaultStyles: false,
    onSubmit() {
      clearFeedback();
      submit.textContent = "Sending…";
      // Formspree reads the fields after this callback. Inert fields are still submitted.
      for (const group of groups) group.inert = true;
      slowRequest = window.setTimeout(() => {
        showEmailOption("We’re still waiting for confirmation.");
      }, 25000);
    },
    onSuccess() {
      finishRequest();
      form.reset();
      status.focus();
    },
    onError() {
      finishRequest();
      const invalid = form.querySelector('[aria-invalid="true"]');
      if (invalid) {
        feedback.textContent = "Check the highlighted details and send your inquiry again.";
        invalid.focus();
      } else {
        showEmailOption("We couldn’t send your inquiry.");
        status.focus();
      }
    },
    onFailure() {
      finishRequest();
      showEmailOption("We couldn’t confirm receipt.");
      status.focus();
    }
  });
})();
