import { initialsOf } from "./initials";

/** Round photo of a person, or their initials. Decorative: the name is always written next to it. */
export default function MemberAvatar({ name, photoUrl, className = "w-11 h-11 text-[14px]" }) {
  return (
    <span
      aria-hidden="true"
      className={`shrink-0 overflow-hidden rounded-full bg-[#204654] text-white font-semibold flex items-center justify-center ${className}`}
    >
      {photoUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={photoUrl} alt="" className="w-full h-full object-cover" />
      ) : (
        initialsOf(name)
      )}
    </span>
  );
}
