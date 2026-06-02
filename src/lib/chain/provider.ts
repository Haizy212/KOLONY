/**
 * ChainProvider — the swappable interface between the platform and the Stellar
 * network / Soroban contracts.
 *
 * The MVP ships a DB-backed mock implementation (MockChainProvider). A real
 * Soroban + Stellar testnet implementation can be added later behind the same
 * interface without touching application code.
 *
 * All amounts are integer stroops (BigInt).
 */

export type AccountKind = "USER" | "PLATFORM" | "ESCROW" | "SPONSOR";
export type TxType = "MINT" | "TRANSFER" | "CONTRACT_CALL" | "DISTRIBUTION";
export type TxStatus = "SUBMITTED" | "CONFIRMED" | "FAILED";

export interface ChainAccount {
  address: string;
  name?: string;
  kind: AccountKind;
}

export interface TxReceipt {
  hash: string;
  status: TxStatus;
  memo?: string;
  /** Human-readable description for explorers / receipts. */
  summary: string;
}

export interface ContractEvent {
  type: string;
  data: Record<string, unknown>;
}

export interface ContractCallResult {
  hash: string;
  ok: boolean;
  events: ContractEvent[];
  state: Record<string, unknown>;
}

export interface ChainProvider {
  readonly name: string;

  createAccount(input: { name?: string; kind: AccountKind }): Promise<ChainAccount>;

  /** Faucet / deposit: credit USDC to an account from the platform issuer. */
  fundUsdc(address: string, amountStroops: bigint, memo?: string): Promise<TxReceipt>;

  getBalance(address: string, assetCode: string): Promise<bigint>;

  /** Mint an asset to an account (issuer authority). */
  mint(assetCode: string, to: string, amountStroops: bigint, memo?: string): Promise<TxReceipt>;

  /** Transfer an asset between accounts. Fails (throws) on insufficient funds. */
  transfer(
    from: string,
    to: string,
    assetCode: string,
    amountStroops: bigint,
    memo?: string
  ): Promise<TxReceipt>;

  /** Invoke a Soroban contract method. */
  callContract(
    contractId: string,
    method: string,
    args: Record<string, unknown>
  ): Promise<ContractCallResult>;

  getContractState(contractId: string): Promise<Record<string, unknown>>;
}
