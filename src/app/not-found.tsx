import { PageTitle } from "@/components/ui/PageTitle";
import { ShutterLink } from "@/features/transition/ShutterLink";

export default function NotFound() {
  return <PageTitle title="Out of frame"><p>There’s nothing at this address. The river is this way.</p><p><ShutterLink className="btn" href="/">Back to the Nile</ShutterLink></p></PageTitle>;
}
