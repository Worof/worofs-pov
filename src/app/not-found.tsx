import { OutOfFrame } from "@/components/layout/OutOfFrame";
import { SiteFrame } from "@/components/layout/SiteFrame";

/** For addresses outside every route group, which have no frame of their own. */
export default function NotFound() {
  return <SiteFrame><OutOfFrame /></SiteFrame>;
}
