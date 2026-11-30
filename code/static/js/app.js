// Show only the late-policy setting that applies. Without JavaScript both stay visible.
const policy = document.querySelector("#id_late_policy");
if (policy) {
  const sync = () => {
    for (const input of document.querySelectorAll("[data-policy]")) {
      input.closest(".field").hidden = input.dataset.policy !== policy.value;
    }
  };
  policy.addEventListener("change", sync);
  sync();
}

// Split-flap countdown to the next cutoff, counted on the server clock (data-now), not the device clock.
for (const clock of document.querySelectorAll("[data-countdown]")) {
  const due = Date.parse(clock.dateTime), skew = Date.parse(clock.dataset.now) - Date.now();
  const board = document.createElement("span");
  board.className = "flip"; board.setAttribute("aria-hidden", "true");
  board.innerHTML = ["days", "hours", "min", "sec"].map((unit) => `<span class="flip-group"><span class="flap"></span><span class="flap"></span><small>${unit}</small></span>`).join("");
  clock.append(board); clock.classList.add("is-live");
  const flaps = [...board.querySelectorAll(".flap")];
  const tick = () => {
    const left = Math.max(0, Math.floor((due - Date.now() - skew) / 1000));
    const digits = [Math.min(Math.floor(left / 86400), 99), Math.floor(left / 3600) % 24, Math.floor(left / 60) % 60, left % 60].map((n) => String(n).padStart(2, "0")).join("");
    flaps.forEach((flap, i) => {
      if (flap.dataset.v === digits[i]) return;
      const old = flap.dataset.v || digits[i];
      flap.dataset.v = digits[i];
      flap.innerHTML = `<b class="t">${digits[i]}</b><b class="b">${old}</b><b class="t leaf">${old}</b><b class="b leaf">${digits[i]}</b>`;
    });
    board.classList.toggle("is-soon", left < 86400);
  };
  tick(); setInterval(tick, 1000);
}
