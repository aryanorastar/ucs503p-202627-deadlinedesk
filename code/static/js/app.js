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
