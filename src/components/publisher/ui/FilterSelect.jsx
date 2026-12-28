import { inputClass } from "../posts/PostFormParts";
import MIcon from "./MIcon";

/** A labelled dropdown above a list. The first option, `allLabel`, has the value "" (no filter). */
export default function FilterSelect({ id, label, value, onChange, allLabel, options }) {
  return (
    <div className="flex flex-col gap-1.5 flex-1 sm:max-w-[240px]">
      <label htmlFor={id} className="text-[12px] font-medium text-[#525252]">
        {label}
      </label>
      <div className="relative flex items-center">
        <select
          id={id}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className={`${inputClass(false)} h-10 px-3 pr-9 appearance-none cursor-pointer`}
        >
          <option value="">{allLabel}</option>
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <MIcon name="expand_more" size={20} className="text-[#777777] absolute right-2.5 pointer-events-none" />
      </div>
    </div>
  );
}
