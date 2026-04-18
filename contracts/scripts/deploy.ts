import { ethers, network, run } from "hardhat";
import * as fs from "fs";
import * as path from "path";

async function main() {
  const [deployer] = await ethers.getSigners();
  console.log("部署账户:", deployer.address);
  console.log("网络:", network.name);
  console.log(
    "账户余额:",
    ethers.formatEther(await ethers.provider.getBalance(deployer.address)),
    "ETH"
  );

  // 1. 部署 MockUSDT
  console.log("\n正在部署 MockUSDT...");
  const MockUSDT = await ethers.getContractFactory("MockUSDT");
  const mockUSDT = await MockUSDT.deploy();
  await mockUSDT.waitForDeployment();
  const usdtAddress = await mockUSDT.getAddress();
  console.log("MockUSDT 已部署至:", usdtAddress);

  // 2. 部署 TokenShop
  console.log("\n正在部署 TokenShop...");
  const TokenShop = await ethers.getContractFactory("TokenShop");
  const tokenShop = await TokenShop.deploy(usdtAddress);
  await tokenShop.waitForDeployment();
  const shopAddress = await tokenShop.getAddress();
  console.log("TokenShop 已部署至:", shopAddress);

  // 3. 部署 SimpleSwap（1 ETH = 3000 USDT）
  console.log("\n正在部署 SimpleSwap...");
  const SimpleSwap = await ethers.getContractFactory("SimpleSwap");
  const simpleSwap = await SimpleSwap.deploy(usdtAddress, 3000);
  await simpleSwap.waitForDeployment();
  const swapAddress = await simpleSwap.getAddress();
  console.log("SimpleSwap 已部署至:", swapAddress);
  console.log("初始汇率: 1 ETH = 3000 USDT");

  // 4. 添加示例商品
  console.log("\n添加示例商品...");
  const tx1 = await tokenShop.addProduct(
    "高级 NFT 通行证",
    ethers.parseUnits("10", 6),
    "https://picsum.photos/seed/nftpass/400/300"
  );
  await tx1.wait();
  console.log("商品1: 高级 NFT 通行证 - 10 USDT");

  const tx2 = await tokenShop.addProduct(
    "黄金会员资格",
    ethers.parseUnits("50", 6),
    "https://picsum.photos/seed/goldmember/400/300"
  );
  await tx2.wait();
  console.log("商品2: 黄金会员资格 - 50 USDT");

  const tx3 = await tokenShop.addProduct(
    "专属徽章",
    ethers.parseUnits("5", 6),
    "https://picsum.photos/seed/badge2024/400/300"
  );
  await tx3.wait();
  console.log("商品3: 专属徽章 - 5 USDT");

  const tx4 = await tokenShop.addProduct(
    "白名单资格",
    ethers.parseUnits("100", 6),
    "https://picsum.photos/seed/whitelist/400/300"
  );
  await tx4.wait();
  console.log("商品4: 白名单资格 - 100 USDT");

  // 5. 将合约地址写入前端配置文件
  const deploymentInfo = {
    network: network.name,
    chainId: network.config.chainId,
    contracts: {
      MockUSDT: usdtAddress,
      TokenShop: shopAddress,
      SimpleSwap: swapAddress,
    },
    deployedAt: new Date().toISOString(),
  };

  const outputPath = path.join(
    __dirname,
    "../../frontend/src/config/deployment.json"
  );
  fs.mkdirSync(path.dirname(outputPath), { recursive: true });
  fs.writeFileSync(outputPath, JSON.stringify(deploymentInfo, null, 2));
  console.log("\n合约地址已写入前端配置:", outputPath);
  console.log(JSON.stringify(deploymentInfo, null, 2));

  // 6. Sepolia 网络时自动验证合约
  if (network.name === "sepolia") {
    console.log("\n等待区块确认后进行合约验证...");
    await new Promise((resolve) => setTimeout(resolve, 30000));

    for (const [name, address, args] of [
      ["MockUSDT",  usdtAddress,  []],
      ["TokenShop", shopAddress,  [usdtAddress]],
      ["SimpleSwap",swapAddress,  [usdtAddress, 3000]],
    ] as [string, string, unknown[]][]) {
      try {
        await run("verify:verify", { address, constructorArguments: args });
        console.log(`${name} 验证成功`);
      } catch (e: any) {
        if (e.message?.includes("Already Verified")) {
          console.log(`${name} 已验证`);
        } else {
          console.error(`${name} 验证失败:`, e.message);
        }
      }
    }
  }

  console.log("\n=== 部署完成 ===");
  console.log("MockUSDT :", usdtAddress);
  console.log("TokenShop:", shopAddress);
  console.log("SimpleSwap:", swapAddress);
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
