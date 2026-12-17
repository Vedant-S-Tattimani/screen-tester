type Field = [label: string, initial: number];
type Calculator = {
  id: string;
  title: string;
  description: string;
  fields: Field[];
  calculate: (...args: number[]) => Record<string, number>;
};

const resolution: Field[] = [
  ["Width (px)", 1920],
  ["Height (px)", 1080],
];
const refresh: Field = ["Refresh rate (Hz)", 144];

export const calculators: Calculator[] = [
  {
    id: "frame-budget",
    title: "Frame time calculator",
    description:
      "See the time available per frame and the spare time after rendering.",
    fields: [refresh, ["Render time (ms)", 5]],
    calculate: (hz, time) => ({
      "Frame interval (ms)": 1000 / hz,
      "Time left (ms)": 1000 / hz - time,
    }),
  },
  {
    id: "pixel-throughput",
    title: "Pixel throughput calculator",
    description:
      "Compare active pixels per second at a given resolution and refresh rate.",
    fields: [...resolution, refresh],
    calculate: (w, h, hz) => ({
      "Megapixels per frame": (w * h) / 1e6,
      "Megapixels per second": (w * h * hz) / 1e6,
    }),
  },
  {
    id: "render-scale",
    title: "Render scale calculator",
    description:
      "Convert a game’s render scale into dimensions and relative pixel workload.",
    fields: [...resolution, ["Render scale (%)", 75]],
    calculate: (w, h, s) => ({
      "Width (px)": Math.round((w * s) / 100),
      "Height (px)": Math.round((h * s) / 100),
      "Pixel count (%)": (s * s) / 100,
    }),
  },
  {
    id: "framebuffer-memory",
    title: "Frame buffer memory",
    description:
      "Estimate memory for uncompressed color buffers, excluding padding and depth.",
    fields: [...resolution, ["Bits per pixel", 32], ["Buffer count", 3]],
    calculate: (w, h, b, n) => ({
      "One buffer (MiB)": (w * h * b) / 8388608,
      "Total (MiB)": (w * h * b * n) / 8388608,
    }),
  },
  {
    id: "recording-size",
    title: "Recording size calculator",
    description:
      "Estimate file size from combined audio and video bitrate before container overhead.",
    fields: [
      ["Bitrate (Mbps)", 12],
      ["Duration (minutes)", 30],
    ],
    calculate: (rate, m) => ({
      "Size (GB)": (rate * m * 60) / 8000,
      "Per minute (MB)": rate * 7.5,
    }),
  },
  {
    id: "display-energy",
    title: "Monitor energy cost",
    description:
      "Estimate annual electricity use and cost in your currency. Excludes standby.",
    fields: [
      ["Power (W)", 40],
      ["Hours per day", 8],
      ["Cost per kWh", 0.15],
    ],
    calculate: (w, h, c) => ({
      "Annual use (kWh)": w * h * 0.365,
      "Annual cost": w * h * 0.365 * c,
    }),
  },
  {
    id: "field-of-view",
    title: "Screen field of view",
    description:
      "Calculate horizontal and vertical viewing angles from a centered seat.",
    fields: [
      ["Screen width (cm)", 60],
      ["Screen height (cm)", 34],
      ["Distance (cm)", 70],
    ],
    calculate: (w, h, d) => ({
      "Horizontal (°)": (360 / Math.PI) * Math.atan(w / (2 * d)),
      "Vertical (°)": (360 / Math.PI) * Math.atan(h / (2 * d)),
    }),
  },
  {
    id: "video-fit",
    title: "Video letterbox calculator",
    description:
      "Preview how much space a video leaves unused when fitted without cropping.",
    fields: [
      ...resolution,
      ["Video width (px)", 1920],
      ["Video height (px)", 800],
    ],
    calculate: (w, h, x, y) => {
      const scale = Math.min(w / x, h / y);
      return {
        "Top and bottom (px each)": (h - y * scale) / 2,
        "Left and right (px each)": (w - x * scale) / 2,
        "Used area (%)": ((x * y * scale ** 2) / (w * h)) * 100,
      };
    },
  },
  {
    id: "motion-distance",
    title: "Motion per frame",
    description:
      "Work out the travel of a moving target between refreshes and across the screen.",
    fields: [["Speed (px/s)", 960], refresh, ["Screen width (px)", 1920]],
    calculate: (v, hz, w) => ({
      "Pixels per frame": v / hz,
      "Crossing time (s)": w / v,
    }),
  },
  {
    id: "video-wall",
    title: "Video wall planner",
    description:
      "Find the full canvas size for identical panels arranged without bezel compensation.",
    fields: [...resolution, ["Columns", 3], ["Rows", 2]],
    calculate: (w, h, c, r) => ({
      "Canvas width (px)": w * c,
      "Canvas height (px)": h * r,
      Panels: c * r,
    }),
  },
];

export const instruments = [
  ["frame-skipping","Frame skipping photo test","Photograph a moving sequence to inspect gaps in displayed frames."],
  ["chroma-subsampling","Chroma subsampling test","Compare fine color detail with a monochrome reference for 4:4:4 clarity."],
  ["line-pairs","Pixel line pairs","Check fine vertical, horizontal and checkerboard detail at selectable pixel widths."],
  ["reading-motion","Scrolling text clarity","Compare moving and stationary text at different speeds and polarities."],
  [
    "key-rollover",
    "Keyboard rollover test",
    "Hold several keys in the test area. Check which keys register together.",
  ],
  [
    "mouse-buttons",
    "Mouse button test",
    "Press mouse buttons inside the pad to check button identity and counts.",
  ],
  [
    "wheel-test",
    "Scroll wheel test",
    "Scroll over the pad to inspect wheel direction, units and event count.",
  ],
  [
    "pen-pressure",
    "Stylus pressure test",
    "Draw with a pressure-sensitive pen to inspect pressure, tilt and peak pressure.",
  ],
  [
    "contrast-ratio",
    "Text contrast checker",
    "Compare foreground and background colors with a live sample and contrast ratio.",
  ],
  [
    "frame-pacing",
    "Frame interval recorder",
    "Record 120 browser frame intervals to spot long frames. Keep this tab visible.",
  ],
  [
    "viewport",
    "Live viewport inspector",
    "Resize or zoom the window to compare the layout viewport with the visible area.",
  ],
].map(([id, title, description]) => ({ id, title, description }));

export const studio = [
 ["sync-displays","Synchronized displays","Open a second window, move it to another display and change both patterns together."],
 ["rgb-isolation","RGB channel isolation","Adjust red, green and blue separately to inspect individual channels."],
 ["dirty-screen","Dirty screen effect","Follow the moving markers and look for stationary patches on gray."],
 ["black-crush","Black crush","Look for the first gray step you can distinguish from black."],
 ["white-clipping","White clipping","Find light shades that disappear into the white background."],
 ["oled-usage","OLED usage log","Record display hours and review your inspection history. This does not measure panel wear."],
 ["warm-up","Monitor warm-up timer","Set a reminder before calibration. Use the warm-up time recommended for your monitor."],
 ["resolution-preview","Resolution simulator","Preview a virtual pixel grid scaled to fit this display. System resolution stays unchanged."],
 ["crosshair","Gaming crosshair","Try different sights against bright, dark and mixed backgrounds."],
 ["projector-grid","Projector alignment","Check corners, focus, straight lines and the center circle in fullscreen."],
 ["phone-remote","Phone remote","Control solid colors and grids on another screen with a private browser connection."],
 ["photo-review","Photo defect review","Check a photo of a uniform screen for unusual spots. Save local evidence for a report."],
 ["playlists","Test playlists","Build a reusable list of tests or repeat unresolved checks from an earlier report."],
 ["backup","Backup and restore","Transfer local settings, saved inspections, favorites, evidence and playlists between browsers."],
 ["health-history","Display health history","Compare recorded issues, uncertain results and pixel markers over time."],
 ["warranty","Warranty report","Print an inspection with your contact details, notes and selected photo evidence."]
].map(([id,title,description])=>({id,title,description}));
export const labTools = [...studio,...instruments, ...calculators].map(
  ({ id, title, description }) => ({
    id,
    title,
    description,
    href: `/tools/${id}`,
  }),
);
