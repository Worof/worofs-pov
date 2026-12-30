import { notFound } from "next/navigation";

/** Any deeper address that no page answers to. */
export default function Nowhere() {
  notFound();
}
