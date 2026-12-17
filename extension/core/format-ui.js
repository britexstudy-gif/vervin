// Layer 1: XSS-Safe Rich Text & Code Formatter (Classic script shared by content.js & popup.html)
(function (root) {
  function vervinEscape(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  // Safely formats inline **bold**, `code`, fenced ```code```, and line breaks cleanly
  function vervinFormatRich(str) {
    const raw = String(str || "").trim();
    if (!raw) return "";

    const codeBlocks = [];
    let safe = raw.replace(/```(?:\w+)?\n?([\s\S]*?)```/g, (_, code) => {
      const idx = codeBlocks.length;
      codeBlocks.push(`<pre class="vv-code-block"><code>${vervinEscape(code.trim())}</code></pre>`);
      return `__VV_BLOCK_${idx}__`;
    });

    safe = vervinEscape(safe);
    safe = safe.replace(/`([^`\n]+)`/g, '<code class="vv-inline-code">$1</code>');
    safe = safe.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
    safe = safe.replace(/\n{2,}/g, "<br/><br/>").replace(/\n/g, "<br/>");

    safe = safe.replace(/__VV_BLOCK_(\d+)__/g, (_, i) => codeBlocks[Number(i)] || "");
    return safe;
  }

  root.vervinEscape = vervinEscape;
  root.vervinFormatRich = vervinFormatRich;
})(typeof globalThis !== "undefined" ? globalThis : window);
