/* Factory Finish — trade enquiry form → Supabase + optional WhatsApp */

(() => {
  "use strict";

  const SUPABASE_URL = "https://xflljearjaiwcjortoam.supabase.co";
  const SUPABASE_KEY = "sb_publishable_hmGo4sXrYgPk3R_AY05aMA_8-qGGCJl";
  const WHATSAPP_NUMBER = "447740011033";

  const form = document.getElementById("tradeForm");
  const submitBtn = document.getElementById("tradeSubmit");
  if (!form || !submitBtn || !window.supabase) return;

  const supabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
  const media = window.FFLeadMedia?.bind({
    input: document.getElementById("leadMedia"),
    camera: document.getElementById("leadMediaCamera"),
    list: document.getElementById("leadMediaList"),
    error: document.getElementById("leadMediaError"),
    count: document.getElementById("leadMediaCount"),
  });
  const progressEls = {
    root: document.getElementById("tradeProgress"),
    track: document.getElementById("tradeProgressTrack"),
    bar: document.getElementById("tradeProgressBar"),
    text: document.getElementById("tradeProgressText"),
    button: submitBtn,
  };

  const val = (id) => document.getElementById(id)?.value.trim() ?? "";

  const buildWhatsAppMessage = (data) => {
    let text = "Good Day Factory F, we are considering using your services and are willing to have a discussion. Our details and scope of work are below…\n\n";
    text += `Company Name: ${data.company_name}\n`;
    text += `Postcode: ${data.postcode}\n`;
    text += `Business Type: ${data.business_type}\n`;
    text += `Commitment: ${data.commitment}\n`;
    text += `Est Wheels Per Week: ${data.est_wheels_per_week}\n`;
    text += `Contact Number: ${data.contact_number}\n`;
    text += `Email Address: ${data.email}\n\n`;
    text += "Please reach out to discuss";
    return text;
  };

  const whatsAppUrl = (data) =>
    `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(buildWhatsAppMessage(data))}`;

  const showConfirmation = (data) => {
    const waUrl = whatsAppUrl(data);
    form.outerHTML = `
      <div class="form-confirm" role="status" aria-live="polite">
        <div class="form-confirm__icon" aria-hidden="true">✓</div>
        <h2 class="form-confirm__title">Enquiry received</h2>
        <p class="form-confirm__lead">Thanks — we've received your enquiry and will be in touch shortly.</p>
        <p class="form-confirm__hint">You can also send your enquiry direct to WhatsApp for added urgency.</p>
        <a class="btn btn--ghost form-confirm__whatsapp" href="${waUrl}" target="_blank" rel="noopener noreferrer">Continue to WhatsApp</a>
      </div>`;
  };

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (submitBtn.disabled) return;

    const data = {
      company_name: val("companyName"),
      postcode: val("postcode"),
      business_type: val("businessType"),
      commitment: val("commitment"),
      est_wheels_per_week: val("estWheelsPerWeek"),
      contact_number: val("contactNumber"),
      email: val("email"),
    };

    submitBtn.disabled = true;
    media?.setBusy(true);
    submitBtn.textContent = "Submitting…";

    const leadId = crypto.randomUUID();
    let mediaPaths = [];

    try {
      const files = media?.files() ?? [];
      if (files.length && window.FFLeadMedia) {
        mediaPaths = await window.FFLeadMedia.uploadFiles(supabase, leadId, files, (state) => {
          window.FFLeadMedia.renderProgress(progressEls, state);
        });
      }
    } catch (err) {
      console.error("Lead media upload failed:", err);
    }

    submitBtn.textContent = "Submitting…";

    const payload = {
      id: leadId,
      company_name: data.company_name,
      postcode: data.postcode || null,
      business_type: data.business_type || null,
      commitment: data.commitment || null,
      est_wheels_per_week: data.est_wheels_per_week || null,
      contact_number: data.contact_number,
      email: data.email || null,
      media_paths: mediaPaths.length ? mediaPaths : null,
      source_page: document.title,
    };

    let saved = false;
    try {
      let { error } = await supabase.from("trade_leads").insert(payload);
      if (error) {
        console.error("Supabase insert failed:", error);
        const { id, media_paths, ...basic } = payload;
        const retry = await supabase.from("trade_leads").insert(basic);
        if (retry.error) console.error("Supabase insert failed:", retry.error);
        else saved = true;
      } else {
        saved = true;
      }
    } catch (err) {
      console.error("Supabase insert failed:", err);
    }

    media?.release();
    if (saved) {
      showConfirmation(data);
      return;
    }

    submitBtn.disabled = false;
    media?.setBusy(false);
    submitBtn.textContent = "Submit enquiry";
    window.alert(
      "Sorry — we couldn't send your enquiry just now. Please try again, or message us on WhatsApp.",
    );
  });
})();
