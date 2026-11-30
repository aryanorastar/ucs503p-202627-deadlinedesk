// Loaded before first paint. Marks that scripting works (press targets stay hidden until stamped),
// and lets a list row's title morph into the detail page title in browsers with cross-document view transitions.
document.documentElement.classList.add("js");
const morph = (url, transition) => {
  const row = [...document.querySelectorAll("a.ledger-row")].find((link) => link.href === url);
  const title = row && row.querySelector("strong");
  if (!title) return;
  title.style.viewTransitionName = "record-title";
  transition.finished.catch(() => {}).finally(() => { title.style.viewTransitionName = ""; });
};
addEventListener("pageswap", (event) => { if (event.viewTransition && event.activation) morph(event.activation.entry.url, event.viewTransition); });
addEventListener("pagereveal", (event) => { if (event.viewTransition && window.navigation && navigation.activation && navigation.activation.from) morph(navigation.activation.from.url, event.viewTransition); });
