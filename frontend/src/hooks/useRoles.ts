import { useCallback, useEffect, useState } from "react";
import { useThor, useWallet } from "@vechain/dapp-kit-react";
import { ABIContract, Clause, Address } from "@vechain/sdk-core";
import { ROLE_MANAGER_ADDRESS, ROLES, type RoleName } from "../config";
import { useDevSigner } from "./useDevSigner";
// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore
import RoleManagerArtifact from "@contracts/RoleManager.sol/RoleManager.json";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const abiContract = ABIContract.ofAbi(RoleManagerArtifact.abi as any);

function fn(name: string) {
  return abiContract.getFunction(name);
}

export function useRoles() {
  const thor      = useThor();
  const devSigner = useDevSigner();
  const dappKit   = useWallet();

  const account            = devSigner?.account ?? dappKit.account;
  const requestTransaction = devSigner?.requestTransaction ?? dappKit.requestTransaction;
  const [userRole, setUserRole] = useState<RoleName | null>(null);
  const [loading, setLoading]   = useState(false);

  const detectRole = useCallback(async (address: string): Promise<RoleName | null> => {
    for (const [name, hash] of Object.entries(ROLES) as [RoleName, string][]) {
      const result = await thor.contracts.executeCall(
        ROLE_MANAGER_ADDRESS,
        fn("hasRole"),
        [hash, address]
      );
      if (result.success && result.result.plain) return name;
    }
    return null;
  }, [thor]);

  useEffect(() => {
    if (!account) { setUserRole(null); return; }
    setLoading(true);
    detectRole(account)
      .then(setUserRole)
      .finally(() => setLoading(false));
  }, [account, detectRole]);

  async function sendRoleClause(method: string, role: RoleName, address: string): Promise<string> {
    const clause = Clause.callFunction(
      Address.of(ROLE_MANAGER_ADDRESS),
      fn(method),
      [ROLES[role], address]
    );
    const { txid } = await requestTransaction([{
      to:    clause.to!,
      value: clause.value,
      data:  clause.data,
    }]);
    return txid;
  }

  async function grantActorRole(role: RoleName, address: string): Promise<string> {
    return sendRoleClause("grantActorRole", role, address);
  }

  async function revokeActorRole(role: RoleName, address: string): Promise<string> {
    return sendRoleClause("revokeActorRole", role, address);
  }

  return {
    userRole,
    loading,
    detectRole,
    grantActorRole,
    revokeActorRole,
  };
}
