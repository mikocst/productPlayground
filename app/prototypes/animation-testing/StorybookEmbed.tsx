"use client";

// A Storybook story inside the animated subject. The story is its own cross-origin page, so the animation runs on the
// wrapper here, and a transparent overlay takes hover and press (events inside a cross-origin iframe never reach this
// page). The story is scaled down to fit the cell, never up.

type Props = { url: string; width: number; height: number; fit: number };

export function StorybookEmbed({ url, width, height, fit }: Props) {
  const scale = Math.max(0.1, Math.min(1, fit));
  return (
    <div className="relative overflow-hidden rounded-md" style={{ width: width * scale, height: height * scale }}>
      <iframe
        src={url}
        title="Storybook story"
        // Cross-origin by construction (storyFrameUrl refuses this app's origin), so same-origin here is the story's own.
        sandbox="allow-scripts allow-same-origin allow-forms"
        referrerPolicy="no-referrer"
        loading="lazy"
        className="absolute left-0 top-0 origin-top-left border-0"
        style={{ width, height, transform: `scale(${scale})` }}
      />
      <div aria-hidden className="absolute inset-0" />
    </div>
  );
}
