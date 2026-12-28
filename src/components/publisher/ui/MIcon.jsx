/** Material Symbols Outlined icon (the font is loaded in the root layout). Decorative by default. */
export default function MIcon({ name, className = "", size = 18 }) {
  return (
    <span
      aria-hidden="true"
      className={`material-symbols-outlined select-none leading-none ${className}`}
      style={{ fontSize: size }}
    >
      {name}
    </span>
  );
}
