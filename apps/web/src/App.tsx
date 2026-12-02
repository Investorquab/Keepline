import { useEffect, useState } from "react";
import { Landing } from "./components/Landing";
import Dashboard from "./Dashboard";
import SelfServeApp from "./SelfServeApp";
import { SponsorFocused } from "./components/SponsorFocused";
import { sponsorTarget } from "./lib/sponsor";

type Route = "landing" | "app" | "demo" | "sponsor";

function currentRoute(): Route {
  if (sponsorTarget()) return "sponsor";
  const h = location.hash.replace(/^#\/?/, "");
  if (h === "demo") return "demo";
  if (h === "app" || location.pathname.replace(/\/$/, "").endsWith("/app")) return "app";
  return "landing";
}

export default function App() {
  const [route, setRoute] = useState<Route>(currentRoute());
  useEffect(() => {
    const on = () => setRoute(currentRoute());
    window.addEventListener("hashchange", on);
    window.addEventListener("popstate", on);
    return () => {
      window.removeEventListener("hashchange", on);
      window.removeEventListener("popstate", on);
    };
  }, []);

  if (route === "sponsor") return <SponsorFocused />;
  if (route === "app") return <SelfServeApp />;
  if (route === "demo") return <Dashboard />;
  return <Landing />;
}
