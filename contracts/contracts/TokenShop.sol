// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/// @title TokenShop - 使用 USDT 购买商品的链上商店
contract TokenShop is Ownable, ReentrancyGuard {
    IERC20 public immutable usdt;

    struct Product {
        uint256 id;
        string name;
        uint256 price; // 以 USDT 最小单位计价（6位小数），例如 $10 = 10_000_000
        string imageURI;
        bool active;
    }

    uint256 private _nextProductId;
    Product[] private _products;

    // 购买记录：用户地址 => 已购商品 id 列表
    mapping(address => uint256[]) private _purchasedProducts;
    // 防止重复记录：用户地址 => 商品 id => 是否已购买
    mapping(address => mapping(uint256 => bool)) private _hasPurchased;

    event ProductAdded(uint256 indexed productId, string name, uint256 price);
    event ProductPurchased(
        address indexed buyer,
        uint256 indexed productId,
        uint256 price
    );

    constructor(address usdtAddress) Ownable(msg.sender) {
        require(usdtAddress != address(0), "Invalid USDT address");
        usdt = IERC20(usdtAddress);
    }

    /// @notice 仅合约 owner 可以添加商品
    /// @param name 商品名称
    /// @param price 价格（USDT 最小单位，6位小数）
    /// @param imageURI 商品图片 URI
    function addProduct(
        string calldata name,
        uint256 price,
        string calldata imageURI
    ) external onlyOwner returns (uint256) {
        require(bytes(name).length > 0, "Name cannot be empty");
        require(price > 0, "Price must be greater than 0");

        uint256 productId = _nextProductId++;
        _products.push(
            Product({
                id: productId,
                name: name,
                price: price,
                imageURI: imageURI,
                active: true
            })
        );

        emit ProductAdded(productId, name, price);
        return productId;
    }

    /// @notice 获取所有上架中（active）的商品
    function getProducts() external view returns (Product[] memory) {
        uint256 count;
        for (uint256 i = 0; i < _products.length; i++) {
            if (_products[i].active) count++;
        }
        Product[] memory active = new Product[](count);
        uint256 idx;
        for (uint256 i = 0; i < _products.length; i++) {
            if (_products[i].active) {
                active[idx++] = _products[i];
            }
        }
        return active;
    }

    /// @notice 购买商品：需要用户提前 approve 足够的 USDT 额度
    /// @param productId 商品 id
    function buyProduct(uint256 productId) external nonReentrant {
        require(productId < _products.length, "Product does not exist");
        Product storage product = _products[productId];
        require(product.active, "Product is not active");

        uint256 price = product.price;
        require(
            usdt.allowance(msg.sender, address(this)) >= price,
            "Insufficient allowance"
        );
        require(
            usdt.balanceOf(msg.sender) >= price,
            "Insufficient USDT balance"
        );

        bool success = usdt.transferFrom(msg.sender, owner(), price);
        require(success, "USDT transfer failed");

        if (!_hasPurchased[msg.sender][productId]) {
            _hasPurchased[msg.sender][productId] = true;
            _purchasedProducts[msg.sender].push(productId);
        }

        emit ProductPurchased(msg.sender, productId, price);
    }

    /// @notice 获取指定地址已购买的所有商品
    function getPurchasedProducts(
        address buyer
    ) external view returns (Product[] memory) {
        uint256[] storage ids = _purchasedProducts[buyer];
        Product[] memory result = new Product[](ids.length);
        for (uint256 i = 0; i < ids.length; i++) {
            result[i] = _products[ids[i]];
        }
        return result;
    }

    /// @notice 仅 owner 可以上下架商品
    function setProductActive(
        uint256 productId,
        bool active
    ) external onlyOwner {
        require(productId < _products.length, "Product does not exist");
        _products[productId].active = active;
    }
}
