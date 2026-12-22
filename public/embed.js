/*
 * Overkill calculator for blogs. Paste where the calculator should appear:
 *   <script src="https://YOUR-DEPLOYMENT/embed.js" async></script>
 * It adds an iframe right after this tag. Nothing runs on your page apart from these lines,
 * and the reader's numbers stay inside the iframe.
 */
(function () {
  var script = document.currentScript;
  if (!script) return;
  var origin = new URL(script.src).origin;
  var frame = document.createElement("iframe");
  frame.src = origin + "/embed";
  frame.title = "LLM cost calculator by Overkill";
  frame.loading = "lazy";
  frame.style.cssText = "width:100%;max-width:640px;height:460px;border:0;display:block";
  script.parentNode.insertBefore(frame, script.nextSibling);
  window.addEventListener("message", function (event) {
    if (event.origin !== origin || event.source !== frame.contentWindow) return;
    var data = event.data;
    if (data && data.type === "overkill:height" && typeof data.height === "number") {
      frame.style.height = Math.min(Math.max(data.height + 8, 200), 1200) + "px";
    }
  });
})();
