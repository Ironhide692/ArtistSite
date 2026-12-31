/* =========================================================
   JERSON RIVAS: site scripts
   1. Menu and year   2. Work tabs       3. Gallery wall and About text
   4. Lightbox        5. Contact form    6. Project audio
   Each part does nothing on pages that don't need it.
   ========================================================= */

/* ---------- 1. Menu and year ---------- */
const nav = document.getElementById("siteNav");
const toggle = document.querySelector(".nav-toggle");

toggle?.addEventListener("click", () => {
  const isOpen = nav.classList.toggle("is-open");
  toggle.setAttribute("aria-expanded", String(isOpen));
});

const year = document.getElementById("year");
if (year) year.textContent = new Date().getFullYear();

/* ---------- 2. Work tabs ----------
   The address remembers the tab (work.html#sd), so "Back" returns to it. */
const tabs = document.querySelectorAll(".tabs__tab[data-target]");

function showTab(id) {
  tabs.forEach((tab) => {
    const active = tab.dataset.target === id;
    tab.classList.toggle("is-active", active);
    tab.setAttribute("aria-pressed", String(active));
    document.getElementById(tab.dataset.target).classList.toggle("is-hidden", !active);
  });
}

if (tabs.length) {
  tabs.forEach((tab) =>
    tab.addEventListener("click", () => {
      showTab(tab.dataset.target);
      history.replaceState(null, "", "#" + tab.dataset.target);
    }),
  );

  const wanted = location.hash.slice(1);
  if ([...tabs].some((tab) => tab.dataset.target === wanted)) showTab(wanted);
}

/* ---------- 3. Gallery wall and About text ---------- */
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const shots = [...document.querySelectorAll(".shot")];
const filters = document.querySelectorAll("[data-filter]");

shots.forEach((shot) => {
  const video = shot.querySelector("video");

  // give each tile the shape of its photo (or of the clip's poster)
  const picture = new Image();
  picture.onload = () => shot.style.setProperty("--ratio", picture.naturalWidth / picture.naturalHeight);
  picture.src = video ? video.poster : shot.querySelector("img").src;

  // clips play silently while the mouse is over them
  if (video && !calm && matchMedia("(hover: hover)").matches) {
    shot.addEventListener("mouseenter", () => video.play().catch(() => {}));
    shot.addEventListener("mouseleave", () => video.pause());
  }
});

// All / Photos / Videos
filters.forEach((filter) =>
  filter.addEventListener("click", () => {
    const wanted = filter.dataset.filter;
    filters.forEach((other) => {
      other.classList.toggle("is-active", other === filter);
      other.setAttribute("aria-pressed", String(other === filter));
    });
    shots.forEach((shot) => shot.classList.toggle("is-hidden", wanted !== "all" && shot.dataset.type !== wanted));
  }),
);

// About: words light up as you scroll past them
const statement = document.querySelector("[data-reveal]");

if (statement && !calm) {
  const words = statement.textContent
    .trim()
    .split(/\s+/)
    .map((word) => {
      const span = document.createElement("span");
      span.className = "word";
      span.textContent = word;
      return span;
    });
  statement.replaceChildren(...words.flatMap((span) => [span, " "]));

  const light = () => {
    const box = statement.getBoundingClientRect();
    const progress = (innerHeight * 0.85 - box.top) / (box.height + innerHeight * 0.25);
    words.forEach((span, i) => span.classList.toggle("is-lit", i < progress * words.length));
  };
  addEventListener("scroll", light, { passive: true });
  addEventListener("resize", light);
  light();
}

/* ---------- 4. Lightbox ---------- */
const lightbox = document.getElementById("lightbox");

if (lightbox) {
  const image = document.getElementById("lightboxImg");
  const video = document.getElementById("lightboxVideo");
  const closeButton = lightbox.querySelector(".lightbox__close");
  const caption = document.getElementById("lightboxCaption");
  let group = []; // the photos and clips currently shown on the wall
  let index = 0;
  let opener = null;

  const show = (next) => {
    index = (next + group.length) % group.length;
    const media = group[index].querySelector("img, video");
    const isVideo = media.tagName === "VIDEO";
    caption.textContent = [...group[index].querySelectorAll("span")].map((span) => span.textContent).join(" · ");

    video.pause();
    image.style.display = isVideo ? "none" : "block";
    video.style.display = isVideo ? "block" : "none";

    if (isVideo) {
      video.poster = media.poster;
      video.src = media.getAttribute("src");
      video.play().catch(() => {});
    } else {
      video.removeAttribute("src");
      image.src = media.src;
      image.alt = media.alt;
    }
  };

  const close = () => {
    video.pause();
    lightbox.style.display = "none";
    lightbox.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
    opener?.focus({ preventScroll: true });
  };

  shots.forEach((shot) => {
    shot.addEventListener("click", () => {
      group = shots.filter((other) => !other.classList.contains("is-hidden"));
      opener = shot;
      shot.querySelector("video")?.pause();
      lightbox.style.display = "flex";
      lightbox.setAttribute("aria-hidden", "false");
      document.body.style.overflow = "hidden";
      show(group.indexOf(shot));
      closeButton.focus();
    });
  });

  closeButton.addEventListener("click", close);
  lightbox.querySelector(".lightbox__nav--prev").addEventListener("click", () => show(index - 1));
  lightbox.querySelector(".lightbox__nav--next").addEventListener("click", () => show(index + 1));
  lightbox.addEventListener("click", (event) => {
    if (event.target === lightbox) close();
  });

  document.addEventListener("keydown", (event) => {
    if (lightbox.style.display !== "flex") return;
    if (event.key === "Escape") close();
    if (event.key === "ArrowRight") show(index + 1);
    if (event.key === "ArrowLeft") show(index - 1);
  });

  // Swipe on phones
  let startX = null;
  lightbox.addEventListener("touchstart", (event) => (startX = event.changedTouches[0].clientX), { passive: true });
  lightbox.addEventListener("touchend", (event) => {
    const distance = event.changedTouches[0].clientX - startX;
    if (Math.abs(distance) > 50) show(index + (distance < 0 ? 1 : -1));
  });
}

/* ---------- 5. Contact form ----------
   Sends in the background and shows a pop-up message. */
const form = document.querySelector(".form");

function showToast(message, type = "success") {
  let wrap = document.querySelector(".toast-wrap");
  if (!wrap) {
    wrap = document.createElement("div");
    wrap.className = "toast-wrap";
    wrap.setAttribute("aria-live", "polite");
    document.body.appendChild(wrap);
  }
  const toast = document.createElement("div");
  toast.className = `toast toast--${type}`;
  toast.textContent = message;
  wrap.appendChild(toast);
  setTimeout(() => toast.remove(), 5000); // how long the message stays
}

if (form) {
  // the message area must exist before the first message is added
  const wrap = document.createElement("div");
  wrap.className = "toast-wrap";
  wrap.setAttribute("aria-live", "polite");
  document.body.appendChild(wrap);

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const button = form.querySelector("button[type=submit]");
    button.disabled = true;

    try {
      const response = await fetch(form.action, {
        method: "POST",
        body: new FormData(form),
        headers: { Accept: "application/json" },
      });
      if (!response.ok) throw new Error("Form was not accepted");
      form.reset();
      showToast("Thanks! Your message was sent. I will get back to you soon.");
    } catch (error) {
      showToast("Something went wrong. Please try again or email me directly.", "error");
    }
    button.disabled = false;
  });
}

/* ---------- 6. Only one audio excerpt plays at a time ---------- */
const players = document.querySelectorAll("audio");
players.forEach((player) =>
  player.addEventListener("play", () => {
    players.forEach((other) => {
      if (other !== player) other.pause();
    });
  }),
);
