import { getChromaClient } from "@/lib/serverConfig";

export function getChroma() {
  return getChromaClient();
}

const chroma = {
  heartbeat: (...args) => getChroma().heartbeat(...args),
  version: (...args) => getChroma().version(...args),
  countCollections: (...args) => getChroma().countCollections(...args),
  getCollection: (...args) => getChroma().getCollection(...args),
  getOrCreateCollection: (...args) => getChroma().getOrCreateCollection(...args),
};

export default chroma;
