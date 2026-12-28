(function () {
  "use strict";

  document.documentElement.classList.add("js");

  // Access map: draw the paths once, when the diagram scrolls into view.
  var map = document.querySelector("[data-map]");
  if (map) {
    if (!("IntersectionObserver" in window)) {
      map.classList.add("is-drawn");
    } else {
      var seen = new IntersectionObserver(function (entries) {
        if (entries[0].isIntersecting) { map.classList.add("is-drawn"); seen.disconnect(); }
      }, { threshold: 0.35 });
      seen.observe(map);
    }
  }

  // Company size selector: swap starting prices for the chosen size band.
  var sizes = document.querySelector("[data-sizes]");
  if (sizes) {
    var prices = Array.prototype.slice.call(document.querySelectorAll(".price[data-prices]"));
    var tiers = Array.prototype.slice.call(document.querySelectorAll("[data-tiers] li"));
    var euro = function (n) { return "\u20ac" + n.toLocaleString("en-US"); };
    var apply = function (band) {
      prices.forEach(function (el) {
        var value = Number(el.getAttribute("data-prices").split(",")[band]);
        var detail = el.querySelector("span");
        el.textContent = value ? "From " + euro(value) + " " : "Quoted after scoping ";
        el.classList.toggle("is-quoted", !value);
        el.appendChild(detail);
      });
      tiers.forEach(function (li, i) { li.classList.toggle("is-suggested", i === band); });
    };
    sizes.addEventListener("change", function (event) {
      if (event.target.name === "size") apply(Number(event.target.value));
    });
    var checked = sizes.querySelector("input:checked");
    if (checked) apply(Number(checked.value));
  }

  // Show initials if the portrait file is missing.
  var portrait = document.querySelector("[data-portrait]");
  if (portrait) {
    var img = portrait.querySelector("img");
    var hide = function () { portrait.classList.add("no-photo"); };
    if (img.complete && img.naturalWidth === 0) hide();
    img.addEventListener("error", hide);
  }

  // Header hairline once the page scrolls.
  var header = document.querySelector(".site-header");
  if (header) {
    var onScroll = function () { header.classList.toggle("is-scrolled", window.scrollY > 8); };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }

  // Contact form, two modes:
  // - data-endpoint set: posts JSON to it (infra/lead-form files it as an issue in a private repo).
  // - data-endpoint empty: opens an email draft to data-email. Nothing is sent from the page.
  var form = document.querySelector("[data-form]");
  if (!form) return;
  var endpoint = form.getAttribute("data-endpoint");
  var status = form.querySelector("[data-status]");
  var button = form.querySelector("button[type=submit]");
  var email = form.querySelector("#f-email");
  var started = Date.now();
  var required = ["#f-name", "#f-message"].map(function (s) { return form.querySelector(s); });

  if (endpoint) {
    required.push(email);
    button.textContent = "Send";
    form.querySelector("[data-note]").textContent = "I use these details only to reply to you. Leave out passwords and secrets.";
  } else {
    form.querySelector("[data-post-only]").hidden = true;
  }

  required.forEach(function (field) {
    field.addEventListener("input", function () { field.removeAttribute("aria-invalid"); });
  });

  form.addEventListener("submit", function (event) {
    event.preventDefault();
    var missing = required.filter(function (field) { return !field.value.trim(); });
    if (endpoint && email.value.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim())) missing.push(email);
    missing.forEach(function (field) { field.setAttribute("aria-invalid", "true"); });
    if (missing.length) {
      status.textContent = endpoint ? "Please add your name, a work email and a short note." : "Please add your name and a short note.";
      missing[0].focus();
      return;
    }
    var data = {};
    new FormData(form).forEach(function (value, key) { data[key] = String(value).trim(); });

    if (!endpoint) {
      var who = data.name + (data.company ? " (" + data.company + ")" : "");
      var body = data.message + "\r\n\r\n" + who + (data.size ? "\r\nCompany size: " + data.size : "");
      status.textContent = "Opening your email app.";
      window.location.href = "mailto:" + form.getAttribute("data-email") + "?subject=" + encodeURIComponent("Enquiry from " + who) + "&body=" + encodeURIComponent(body);
      return;
    }

    data.elapsed = Date.now() - started;
    button.disabled = true;
    status.textContent = "Sending.";
    fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data)
    }).then(function (res) {
      if (!res.ok) throw new Error(String(res.status));
      form.reset();
      status.textContent = "Thanks. I'll reply to your email within two working days.";
    }).catch(function () {
      status.textContent = "That didn't go through. Try again in a minute, or message me on LinkedIn.";
    }).then(function () { button.disabled = false; });
  });
})();
