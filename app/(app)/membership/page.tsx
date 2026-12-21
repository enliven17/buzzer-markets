import type { Metadata } from "next";

import { MembershipView } from "@/components/membership/membership-view";
import { PreconnectChain } from "@/lib/preconnect";

export const metadata: Metadata = { title: "Membership" };

export default function MembershipPage() {
  return (
    <>
      <PreconnectChain />
      <MembershipView />
    </>
  );
}
