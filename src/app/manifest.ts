import { appManifest } from "@/kit/manifest";
import { SITE } from "@/site";

export const dynamic = "force-static";

export default function manifest() {
  return appManifest("signaturestudio", { description: SITE.description, themeColor: "#e9f0fa", backgroundColor: "#e9f0fa" });
}
