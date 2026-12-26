import "dotenv/config";
export const { JWT_SECRET, MONGODB_URI, PORT = "5058" } = process.env;
export const production =
  process.env.NODE_ENV === "production" || process.env.RENDER === "true";
if (!JWT_SECRET || JWT_SECRET.trim().length < 32)
  throw Error("Set JWT_SECRET to a random secret of at least 32 characters.");
if (
  !/^mongodb(?:\+srv)?:\/\/[^/]+\/[^/?#\s]+(?:\?.*)?$/.test(MONGODB_URI || "")
)
  throw Error("MONGODB_URI must include an explicit database name.");
if (!/^\d+$/.test(PORT) || Number(PORT) < 1 || Number(PORT) > 65535)
  throw Error("PORT must be a valid port number.");

export const origins = (process.env.CLIENT_ORIGIN || "")
  .split(",")
  .map((value) => {
    const raw = value.trim().replace(/\/$/, "");
    let url;
    try {
      url = new URL(raw);
    } catch {}
    if (
      !url ||
      raw !== url.origin ||
      url.hostname.includes("*") ||
      !["http:", "https:"].includes(url.protocol) ||
      (production && url.protocol !== "https:")
    )
      throw Error(
        "Set CLIENT_ORIGIN to exact frontend origins, separated by commas. Production requires HTTPS.",
      );
    return url.origin;
  });
