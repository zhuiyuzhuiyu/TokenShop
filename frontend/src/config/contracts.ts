import type { Address } from "viem";
import deploymentInfo from "./deployment.json";

export const TOKEN_SHOP_ADDRESS = deploymentInfo.contracts.TokenShop as Address;
export const USDT_ADDRESS = deploymentInfo.contracts.MockUSDT as Address;
export const SIMPLE_SWAP_ADDRESS = (deploymentInfo.contracts as Record<string, string>).SimpleSwap as Address | undefined;

// USDT 6位小数
export const USDT_DECIMALS = 6;
