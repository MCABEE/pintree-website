/** Why a part of the page could not load, with a retry. `section` comes from useSection. */
export default function SectionError({ section }) {
  return (
    <div className="py-8 text-center text-[14px]">
      <p role="alert" className="text-[#BA1A1A]">
        {section.error}
      </p>
      <button type="button" onClick={section.reload} className="mt-3 font-medium text-[#204654] underline cursor-pointer">
        Try again
      </button>
    </div>
  );
}
