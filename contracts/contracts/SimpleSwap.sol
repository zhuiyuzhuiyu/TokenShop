// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/Ownable.sol";
import "./MockUSDT.sol";

/// @title SimpleSwap - 用固定汇率将 ETH 兑换成 MockUSDT
/// @notice 仅用于测试网演示，汇率由 owner 设定
contract SimpleSwap is Ownable {
    MockUSDT public immutable usdt;

    /// @notice 汇率：1 ETH 可兑换多少 USDT（整数，例如 3000 代表 1ETH=3000USDT）
    uint256 public rate;

    event Swapped(address indexed user, uint256 ethAmount, uint256 usdtAmount);
    event RateUpdated(uint256 oldRate, uint256 newRate);
    event ETHWithdrawn(address indexed to, uint256 amount);

    constructor(address usdtAddress, uint256 initialRate) Ownable(msg.sender) {
        require(usdtAddress != address(0), "Invalid USDT address");
        require(initialRate > 0, "Rate must be greater than 0");
        usdt = MockUSDT(usdtAddress);
        rate = initialRate;
    }

    /// @notice 发送 ETH 兑换 USDT，汇率 = rate USDT / 1 ETH
    function swapETHForUSDT() external payable {
        require(msg.value > 0, "Must send ETH");

        // ETH 18位小数，USDT 6位小数
        // usdtAmount = msg.value(wei) * rate / 1e18 * 1e6
        // 合并计算：msg.value * rate / 1e12
        uint256 usdtAmount = (msg.value * rate) / 1e12;
        require(usdtAmount > 0, "ETH amount too small");

        // 直接 mint USDT 给用户（MockUSDT 有公开 mint）
        usdt.mint(msg.sender, usdtAmount);

        emit Swapped(msg.sender, msg.value, usdtAmount);
    }

    /// @notice 预估兑换结果（前端调用，不消耗 gas）
    function estimateUSDT(uint256 ethAmount) external view returns (uint256) {
        return (ethAmount * rate) / 1e12;
    }

    /// @notice owner 可以修改汇率
    function setRate(uint256 newRate) external onlyOwner {
        require(newRate > 0, "Rate must be greater than 0");
        emit RateUpdated(rate, newRate);
        rate = newRate;
    }

    /// @notice owner 可以提取合约内积累的 ETH
    function withdrawETH() external onlyOwner {
        uint256 balance = address(this).balance;
        require(balance > 0, "No ETH to withdraw");
        (bool success, ) = owner().call{value: balance}("");
        require(success, "ETH transfer failed");
        emit ETHWithdrawn(owner(), balance);
    }

    receive() external payable {
        // 直接转账 ETH 也触发兑换
        if (msg.value > 0) {
            uint256 usdtAmount = (msg.value * rate) / 1e12;
            if (usdtAmount > 0) {
                usdt.mint(msg.sender, usdtAmount);
                emit Swapped(msg.sender, msg.value, usdtAmount);
            }
        }
    }
}
