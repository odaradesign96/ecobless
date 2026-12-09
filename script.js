(() => {
  "use strict";

  const header = document.querySelector("[data-header]");
  const menuToggle = document.querySelector("[data-menu-toggle]");
  const nav = document.querySelector("[data-nav]");
  const year = document.getElementById("year");

  if (year) {
    year.textContent = new Date().getFullYear();
  }

  const updateHeader = () => {
    if (!header) return;
    header.classList.toggle("is-scrolled", window.scrollY > 24);
  };

  updateHeader();
  window.addEventListener("scroll", updateHeader, { passive: true });

  const closeMenu = () => {
    if (!menuToggle || !nav) return;
    menuToggle.setAttribute("aria-expanded", "false");
    menuToggle.setAttribute("aria-label", "Abrir menú");
    nav.classList.remove("is-open");
    document.body.classList.remove("menu-open");
  };

  if (menuToggle && nav) {
    menuToggle.addEventListener("click", () => {
      const isOpen = menuToggle.getAttribute("aria-expanded") === "true";
      menuToggle.setAttribute("aria-expanded", String(!isOpen));
      menuToggle.setAttribute("aria-label", isOpen ? "Abrir menú" : "Cerrar menú");
      nav.classList.toggle("is-open", !isOpen);
      document.body.classList.toggle("menu-open", !isOpen);
    });

    nav.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", closeMenu);
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") closeMenu();
    });

    window.addEventListener("resize", () => {
      if (window.innerWidth > 1050) closeMenu();
    });
  }

  // Submenú de Servicios
  document.querySelectorAll("[data-dropdown]").forEach((dropdown) => {
    const toggle = dropdown.querySelector(".nav-dropdown-toggle");
    if (!toggle) return;

    const setOpen = (open) => {
      toggle.setAttribute("aria-expanded", String(open));
      dropdown.classList.toggle("is-open", open);
    };

    toggle.addEventListener("click", (event) => {
      event.stopPropagation();
      setOpen(toggle.getAttribute("aria-expanded") !== "true");
    });

    dropdown.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => setOpen(false));
    });

    document.addEventListener("click", (event) => {
      if (!dropdown.contains(event.target)) setOpen(false);
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") setOpen(false);
    });

    dropdown.addEventListener("focusout", (event) => {
      if (event.relatedTarget && !dropdown.contains(event.relatedTarget)) setOpen(false);
    });
  });

  const revealElements = document.querySelectorAll(".reveal");

  if ("IntersectionObserver" in window) {
    const revealObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        });
      },
      {
        threshold: 0.12,
        rootMargin: "0px 0px -40px 0px",
      }
    );

    revealElements.forEach((element) => revealObserver.observe(element));
  } else {
    revealElements.forEach((element) => element.classList.add("is-visible"));
  }

  const accordionButtons = document.querySelectorAll("[data-accordion] button");

  accordionButtons.forEach((button) => {
    button.addEventListener("click", () => {
      const targetId = button.getAttribute("aria-controls");
      const target = targetId ? document.getElementById(targetId) : null;
      const isExpanded = button.getAttribute("aria-expanded") === "true";

      accordionButtons.forEach((otherButton) => {
        if (otherButton === button) return;
        const otherTargetId = otherButton.getAttribute("aria-controls");
        const otherTarget = otherTargetId ? document.getElementById(otherTargetId) : null;
        otherButton.setAttribute("aria-expanded", "false");
        if (otherTarget) otherTarget.hidden = true;
      });

      button.setAttribute("aria-expanded", String(!isExpanded));
      if (target) target.hidden = isExpanded;
    });
  });

  // Formularios: validación, envío a FormSubmit y mensaje de confirmación
  const messages = {
    valueMissing: "Completa este campo.",
    typeMismatch: "Revisa el formato del correo.",
    patternMismatch: "Ingresa un teléfono válido (9 dígitos).",
    tooShort: "Escribe un poco más.",
  };

  const fieldLabel = (field) => {
    const label = field.id ? document.querySelector(`label[for="${field.id}"]`) : null;
    return label ? label.textContent.replace(/[*]/g, "").replace(/^\d+\.\s*/, "").trim() : "este campo";
  };

  document.querySelectorAll("form[data-validate]").forEach((leadForm) => {
    const status = leadForm.querySelector(".form-status");
    const next = leadForm.querySelector("[data-next]");
    const key = leadForm.dataset.sentKey || "form";
    const maxFileMb = 5;

    const setStatus = (text, type) => {
      if (!status) return;
      status.textContent = text;
      status.classList.toggle("is-error", type === "error");
      status.classList.toggle("is-success", type === "success");
    };

    // Al volver de FormSubmit mostramos la confirmación
    const params = new URLSearchParams(window.location.search);
    if (params.get("enviado") === key) {
      setStatus("¡Gracias! Recibimos tu información y te contactaremos a la brevedad.", "success");
      history.replaceState(null, "", window.location.pathname + window.location.hash);
    }

    if (next) {
      next.value = `${window.location.origin}${window.location.pathname}?enviado=${key}#${leadForm.closest("section")?.id || ""}`;
    }

    const fields = leadForm.querySelectorAll("input:not([type=hidden]):not([name=_honey]), select, textarea");

    fields.forEach((field) => {
      field.addEventListener("input", () => {
        if (field.getAttribute("aria-invalid") === "true" && field.checkValidity()) {
          field.removeAttribute("aria-invalid");
        }
      });
    });

    leadForm.addEventListener("submit", (event) => {
      let firstInvalid = null;

      fields.forEach((field) => {
        let valid = field.checkValidity();

        if (valid && field.type === "file" && field.files[0] && field.files[0].size > maxFileMb * 1024 * 1024) {
          valid = false;
          field.dataset.error = `El archivo supera los ${maxFileMb} MB.`;
        } else {
          delete field.dataset.error;
        }

        field.toggleAttribute("aria-invalid", !valid);
        if (!valid) field.setAttribute("aria-invalid", "true");
        if (!valid && !firstInvalid) firstInvalid = field;
      });

      if (firstInvalid) {
        event.preventDefault();
        const reason = Object.keys(messages).find((k) => firstInvalid.validity[k]);
        const detail = firstInvalid.dataset.error || messages[reason] || "Revisa este campo.";
        setStatus(`Revisa «${fieldLabel(firstInvalid)}»: ${detail}`, "error");
        firstInvalid.focus();
        return;
      }

      const button = leadForm.querySelector("button[type=submit]");
      if (button) button.disabled = true;
      setStatus("Enviando…");
    });
  });

  // Indicadores: contador animado al aparecer
  const counters = document.querySelectorAll("[data-count]");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const formatNumber = (n) => n.toLocaleString("es-CL");

  if (counters.length && "IntersectionObserver" in window && !reduceMotion) {
    const runCounter = (el) => {
      const target = Number(el.dataset.count);
      const prefix = el.dataset.prefix || "";
      const duration = 1400;
      const start = performance.now();
      const tick = (now) => {
        const p = Math.min((now - start) / duration, 1);
        const eased = 1 - Math.pow(1 - p, 3);
        el.textContent = prefix + formatNumber(Math.round(target * eased));
        if (p < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    };

    const counterObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        runCounter(entry.target);
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.6 });

    counters.forEach((el) => counterObserver.observe(el));
  }
})();
