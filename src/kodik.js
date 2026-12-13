// WebKit plays native HLS directly. Its first media request must opt into
// CORS, even if the viewer turns enhancement on later. A delayed UI scan
// runs too late for that request. Leave MSE, ads and existing policies alone.
const player = ".fp-player video.fp-engine";
const ads = ".creative-player, .vast-player, .preload-html";

export function prepareKodik(document) {
  const declined = new WeakMap();
  function prepare(video) {
    if (
      !video.matches(player) ||
      video.closest(ads) ||
      video.hasAttribute("crossorigin") ||
      video.srcObject ||
      // During a quality switch WebKit retains the previous currentSrc
      // until it selects the new source. NETWORK_NO_SOURCE is still early.
      (video.currentSrc && video.networkState !== video.NETWORK_NO_SOURCE) ||
      video.readyState !== 0 ||
      !video.canPlayType("application/vnd.apple.mpegurl")
    )
      return;
    const source =
      video.getAttribute("src") ||
      video.querySelector("source[src]")?.getAttribute("src");
    if (!source) return;
    let url;
    try {
      url = new URL(source, document.baseURI);
    } catch {
      return;
    }
    if (
      url.protocol !== "https:" ||
      url.origin === document.location.origin ||
      (!/(^|\.)solodcdn\.com$/.test(url.hostname) &&
        !/\.m3u8$/i.test(url.pathname)) ||
      declined.get(video) === url.href
    )
      return;

    video.crossOrigin = "anonymous";
    // A CDN can decline a CORS request. If the initial media load fails,
    // retry once using the site's policy, before the user has played a frame.
    const clear = () => {
      video.removeEventListener("error", recover);
      video.removeEventListener("loadedmetadata", clear);
    };
    function recover() {
      clear();
      if (
        video.readyState !== 0 ||
        video.crossOrigin !== "anonymous" ||
        (video.currentSrc && video.currentSrc !== url.href) ||
        video.srcObject
      )
        return;
      if ((video.src || video.querySelector("source[src]")?.src) !== url.href)
        return;
      declined.set(video, url.href);
      video.removeAttribute("crossorigin");
      video.load();
    }
    video.addEventListener("error", recover);
    video.addEventListener("loadedmetadata", clear);
  }

  const visit = (node) => {
    if (node.nodeType !== 1) return;
    if (node.localName === "video") prepare(node);
    else if (
      node.localName === "source" &&
      node.parentElement?.localName === "video"
    )
      prepare(node.parentElement);
    else node.querySelectorAll(player).forEach(prepare);
  };
  const observer = new document.defaultView.MutationObserver((records) => {
    for (const entry of records) {
      if (entry.type === "attributes") visit(entry.target);
      else for (const node of entry.addedNodes) visit(node);
    }
  });
  observer.observe(document, {
    subtree: true,
    childList: true,
    attributes: true,
    attributeFilter: ["src"],
  });
  document.querySelectorAll(player).forEach(prepare);
  return observer;
}
