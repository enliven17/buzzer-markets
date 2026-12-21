import type { Metadata } from "next";

import { MembershipView } from "@/components/membership/membership-view";
import { PageTransition } from "@/components/motion/page-transition";
import { PreconnectChain } from "@/lib/preconnect";

export const metadata: Metadata = { title: "Membership" };

export default function MembershipPage() {
  return (
    <PageTransition>
      <PreconnectChain />
      <MembershipView />
    </PageTransition>
  );
}
