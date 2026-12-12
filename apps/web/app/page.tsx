import { EndlessCanvas } from "@/components/canvas/endless-canvas";

import { loadFilesystem } from "@/content/load-filesystem";

export default async function Home() {
  return <EndlessCanvas nodes={await loadFilesystem()} />;
}
