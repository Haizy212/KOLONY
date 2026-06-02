import { MockChainProvider } from "@/lib/chain/mock";
import type { ChainProvider } from "@/lib/chain/provider";

const globalForChain = globalThis as unknown as { chain?: ChainProvider };

/**
 * Returns the configured ChainProvider. The MVP uses the DB-backed mock;
 * swapping in a real Soroban provider later is a one-line change here.
 */
export function getChain(): ChainProvider {
  if (!globalForChain.chain) {
    globalForChain.chain = new MockChainProvider();
  }
  return globalForChain.chain;
}
