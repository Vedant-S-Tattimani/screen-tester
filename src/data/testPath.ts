const tools = new Set([
  "browser-compatibility",
  "dead-pixel-mapper",
  "display-bandwidth-calculator",
  "display-certificate",
  "dpi-calculator",
  "dual-monitor-matcher",
  "eink-refresh-tool",
  "new-monitor-wizard",
  "oled-burn-in-calculator",
  "osd-calibration-guide",
  "screen-recorder",
  "viewing-distance-calculator",
  "voice-recorder",
]);

export function testPath(id: string) {
  if (id === "summary") return "/monitor-inspection/summary";
  return tools.has(id) ? `/tools/${id}` : `/tests/${id}`;
}
