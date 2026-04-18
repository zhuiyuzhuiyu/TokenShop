// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

/// @title MockUSDT - 用于测试的模拟 USDT 代币
/// @notice decimals = 6，与真实 USDT 保持一致
contract MockUSDT is ERC20, Ownable {
    uint8 private constant _DECIMALS = 6;

    constructor() ERC20("Mock USDT", "USDT") Ownable(msg.sender) {
        // 初始 mint 100万 USDT 给部署者
        _mint(msg.sender, 1_000_000 * 10 ** _DECIMALS);
    }

    function decimals() public pure override returns (uint8) {
        return _DECIMALS;
    }

    /// @notice 任何人都可以 mint，仅用于测试环境
    function mint(address to, uint256 amount) external {
        _mint(to, amount);
    }
}
