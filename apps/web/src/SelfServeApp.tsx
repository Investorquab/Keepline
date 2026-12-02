import { useState } from "react";
import { Onboard } from "./components/Onboard";
import { WalletHome } from "./components/WalletHome";
import { currentWallet } from "./lib/wallet";

/** The self-serve app: each user creates/unlocks their own wallet, then manages it. */
export default function SelfServeApp() {
  const [ready, setReady] = useState<boolean>(!!currentWallet());
  if (!ready) return <Onboard onReady={() => setReady(true)} />;
  return <WalletHome onReset={() => setReady(false)} />;
}
