import type { MetadataRoute } from "next";
import { robotsFor } from "@/lib/seo";

// Decided when the site builds.
export default function robots(): MetadataRoute.Robots {
  return robotsFor(process.env);
}
