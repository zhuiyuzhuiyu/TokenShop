import { ethers } from "hardhat";
import { expect } from "chai";
import { TokenShop, MockUSDT } from "../typechain-types";
import { HardhatEthersSigner } from "@nomicfoundation/hardhat-ethers/signers";

describe("TokenShop", function () {
  let tokenShop: TokenShop;
  let mockUSDT: MockUSDT;
  let owner: HardhatEthersSigner;
  let buyer: HardhatEthersSigner;
  let other: HardhatEthersSigner;

  const PRICE_10 = ethers.parseUnits("10", 6); // $10 USDT
  const PRICE_50 = ethers.parseUnits("50", 6); // $50 USDT

  beforeEach(async function () {
    [owner, buyer, other] = await ethers.getSigners();

    const MockUSDTFactory = await ethers.getContractFactory("MockUSDT");
    mockUSDT = await MockUSDTFactory.deploy();

    const TokenShopFactory = await ethers.getContractFactory("TokenShop");
    tokenShop = await TokenShopFactory.deploy(await mockUSDT.getAddress());

    // 给买家 mint 200 USDT
    await mockUSDT.mint(buyer.address, ethers.parseUnits("200", 6));
  });

  describe("addProduct", function () {
    it("owner 可以添加商品", async function () {
      await tokenShop.addProduct("测试商品", PRICE_10, "https://example.com/img.jpg");
      const products = await tokenShop.getProducts();
      expect(products.length).to.equal(1);
      expect(products[0].name).to.equal("测试商品");
      expect(products[0].price).to.equal(PRICE_10);
    });

    it("非 owner 不能添加商品", async function () {
      await expect(
        tokenShop.connect(buyer).addProduct("测试", PRICE_10, "")
      ).to.be.revertedWithCustomError(tokenShop, "OwnableUnauthorizedAccount");
    });
  });

  describe("buyProduct", function () {
    beforeEach(async function () {
      await tokenShop.addProduct("商品A", PRICE_10, "https://example.com/a.jpg");
    });

    it("approve 足够额度后可以购买", async function () {
      await mockUSDT.connect(buyer).approve(await tokenShop.getAddress(), PRICE_10);
      await tokenShop.connect(buyer).buyProduct(0);

      const purchased = await tokenShop.getPurchasedProducts(buyer.address);
      expect(purchased.length).to.equal(1);
      expect(purchased[0].name).to.equal("商品A");
    });

    it("USDT 转给了 owner", async function () {
      const ownerBalanceBefore = await mockUSDT.balanceOf(owner.address);
      await mockUSDT.connect(buyer).approve(await tokenShop.getAddress(), PRICE_10);
      await tokenShop.connect(buyer).buyProduct(0);
      const ownerBalanceAfter = await mockUSDT.balanceOf(owner.address);
      expect(ownerBalanceAfter - ownerBalanceBefore).to.equal(PRICE_10);
    });

    it("额度不足时 revert", async function () {
      await expect(
        tokenShop.connect(buyer).buyProduct(0)
      ).to.be.revertedWith("Insufficient allowance");
    });

    it("余额不足时 revert", async function () {
      // 清空 buyer 余额后测试
      const balance = await mockUSDT.balanceOf(buyer.address);
      await mockUSDT.connect(buyer).transfer(other.address, balance);
      await mockUSDT.connect(buyer).approve(await tokenShop.getAddress(), PRICE_10);
      await expect(
        tokenShop.connect(buyer).buyProduct(0)
      ).to.be.revertedWith("Insufficient USDT balance");
    });

    it("重复购买只记录一次", async function () {
      await mockUSDT.connect(buyer).approve(await tokenShop.getAddress(), PRICE_10 * 2n);
      await tokenShop.connect(buyer).buyProduct(0);
      await tokenShop.connect(buyer).buyProduct(0);

      const purchased = await tokenShop.getPurchasedProducts(buyer.address);
      expect(purchased.length).to.equal(1);
    });
  });
});
