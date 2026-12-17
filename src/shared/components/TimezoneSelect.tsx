import type { SelectHTMLAttributes } from "react";
import { CustomSelect } from "./CustomSelect";

const zones = [
  ...new Set(["UTC", "Asia/Kolkata", ...Intl.supportedValuesOf("timeZone")]),
];
/** Shared IANA timezone control used by organisation, user and personal settings. */
export function TimezoneSelect(props: SelectHTMLAttributes<HTMLSelectElement>) {
  const values = [
    ...new Set([...zones, typeof props.value === "string" ? props.value : ""]),
  ]
    .filter(Boolean)
    .sort();
  return (
    <CustomSelect {...props}>
      {values.map((zone) => (
        <option key={zone} value={zone}>
          {zone}
        </option>
      ))}
    </CustomSelect>
  );
}
