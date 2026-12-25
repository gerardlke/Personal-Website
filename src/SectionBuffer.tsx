export type BufferVariant =
  | 'home-room'
  | 'room-projects'
  | 'projects-about'
  | 'about-leadership'
  | 'leadership-contact';

/**
 * A clean 15% viewport-height solid paper spacer between two adjacent sections.
 * Purely structural/visual (aria-hidden), reserving breathing room for future
 * transition designs without drawn divider lines or color gradients.
 */
export function SectionBuffer({ variant }: { variant: BufferVariant }) {
  return (
    <div
      className={`section-buffer section-buffer--${variant}`}
      data-buffer={variant}
      aria-hidden="true"
    />
  );
}
