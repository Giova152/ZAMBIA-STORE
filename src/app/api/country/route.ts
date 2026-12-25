import { NextRequest, NextResponse } from "next/server";
import { COUNTRIES } from "@/lib/countries";

export async function GET(req: NextRequest) {
  const countryCode = (
    req.headers.get("x-vercel-ip-country") ||
    req.headers.get("cf-ipcountry") ||
    ""
  ).toUpperCase();

  const acceptLang = (req.headers.get("accept-language") || "fr").toLowerCase();
  const isFr = acceptLang.startsWith("fr");

  const country = COUNTRIES.find((c) => c.code === countryCode);

  return NextResponse.json({
    code: country?.code || "FR",
    name: country
      ? isFr
        ? country.nameFr
        : country.nameEn
      : isFr
      ? "France"
      : "France",
  });
}
