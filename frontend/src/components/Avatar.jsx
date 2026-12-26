import { baseURL } from "../services/api";
export function photoUrl(person, key) {
  return person?.[key + "Version"]
    ? baseURL +
        "/users/" +
        person._id +
        "/photo/" +
        key +
        "?v=" +
        person[key + "Version"]
    : undefined;
}
export default function Avatar({ person }) {
  if (person.avatarVersion)
    return (
      <img
        className="avatar"
        src={photoUrl(person, "avatar")}
        alt={person.name}
      />
    );
  const letters = person.name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => Array.from(w)[0])
    .join("")
    .toUpperCase();
  return (
    <span
      className="avatar"
      style={{
        background: ["#ffdf88", "#cce9ff", "#e3d6ff", "#c1f2df", "#ffdbcb"][
          person.name.codePointAt(0) % 5
        ],
      }}
    >
      {letters}
    </span>
  );
}
