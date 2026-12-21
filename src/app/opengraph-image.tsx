import { SOCIAL_IMAGE_SIZE, socialImage } from "@/lib/server/social-image";

export const size = SOCIAL_IMAGE_SIZE;
export const contentType = "image/png";
export const alt = "Overkill: stop paying frontier prices for easy requests";

export default function Image() {
  return socialImage({
    kicker: "Free LLM cost check",
    headline: "Stop paying frontier prices for easy requests",
    footer: "No login",
  });
}
