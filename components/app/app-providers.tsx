"use client";

import { WalletContext, type WalletContextState } from "@solana/wallet-adapter-react";
import { WalletModalContext, type WalletModalContextState } from "@solana/wallet-adapter-react-ui";
import { ConvexProvider, ConvexReactClient } from "convex/react";
import { MotionConfig } from "motion/react";
import { type ComponentType, type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from "react";

import type { WalletBridgeProps } from "./wallet-runtime";
import { hasRememberedWallet, loadWallet } from "./wallet-loader";

const convexUrl = process.env.NEXT_PUBLIC_CONVEX_URL;
/** One client per tab. Null until NEXT_PUBLIC_CONVEX_URL is set (mock mode). */
const convex = convexUrl ? new ConvexReactClient(convexUrl) : null;

function OptionalConvex({ children }: { children: ReactNode }) {
  if (!convex) return <>{children}</>;
  return <ConvexProvider client={convex}>{children}</ConvexProvider>;
}

const notReady = () => Promise.reject(new Error("Wallet is still loading"));

/** Disconnected wallet state until the runtime loads. */
const IDLE_WALLET: WalletContextState = {
  autoConnect: false,
  wallets: [],
  wallet: null,
  publicKey: null,
  connecting: false,
  connected: false,
  disconnecting: false,
  select: () => undefined,
  connect: notReady,
  disconnect: notReady,
  sendTransaction: notReady,
  signTransaction: undefined,
  signAllTransactions: undefined,
  signMessage: undefined,
  signIn: undefined,
};

/**
 * Wallet adapters and web3.js load only for a remembered wallet or on the first "Connect" click.
 * The contexts keep a fixed tree shape, so loading the runtime never remounts the page.
 */
function LazyWallet({ children }: { children: ReactNode }) {
  const [Runtime, setRuntime] = useState<ComponentType<WalletBridgeProps> | null>(null);
  const [wallet, setWallet] = useState<WalletContextState>(IDLE_WALLET);
  const [modal, setModal] = useState<WalletModalContextState | null>(null);
  const openOnLoad = useRef(false);

  const start = useCallback(() => {
    void loadWallet()
      .then((m) => setRuntime(() => m.WalletRuntime))
      .catch(() => {
        openOnLoad.current = false;
      });
  }, []);

  useEffect(() => {
    if (hasRememberedWallet()) start();
  }, [start]);

  useEffect(() => {
    if (modal && openOnLoad.current) {
      openOnLoad.current = false;
      modal.setVisible(true);
    }
  }, [modal]);

  const pendingModal = useMemo<WalletModalContextState>(
    () => ({
      visible: false,
      setVisible: (open: boolean) => {
        openOnLoad.current = open;
        if (open) start();
      },
    }),
    [start],
  );

  return (
    <WalletContext.Provider value={wallet}>
      <WalletModalContext.Provider value={modal ?? pendingModal}>
        {children}
        {Runtime && <Runtime onWallet={setWallet} onModal={setModal} />}
      </WalletModalContext.Provider>
    </WalletContext.Provider>
  );
}

/** Convex live queries, the Solana wallet and motion settings for every route. */
export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <OptionalConvex>
      <LazyWallet>
        <MotionConfig reducedMotion="user">{children}</MotionConfig>
      </LazyWallet>
    </OptionalConvex>
  );
}
