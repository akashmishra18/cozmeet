export function check(condition, message, status = 400) {
  if (!condition)
    throw Object.assign(new Error(message), { status, publicMessage: message });
}
export function field(value, max, min = 1) {
  check(
    typeof value === "string" &&
      value.trim().length >= min &&
      value.trim().length <= max,
    "Enter between " + min + " and " + max + " characters.",
  );
  return value.trim();
}
