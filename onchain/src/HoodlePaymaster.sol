// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {IERC20} from "./HoodleStaking.sol";

interface IRegistryLike {
    function register(string calldata fqn, address resolver_, string calldata metadataURI_)
        external
        payable
        returns (bytes32 node);
    function basePrice(uint256 labelLen) external pure returns (uint256);
    function transferFrom(address from, address to, uint256 tokenId) external;
}

/// @title  HoodlePaymaster — register .agent names paying in $HOODLE at −25%.
/// @notice Sits ON TOP of the immutable HoodleRegistry: the buyer pays
///         $HOODLE (25% cheaper than the ETH sticker price at the configured
///         rate), the paymaster fronts the full ETH fee to the registry from
///         its float and hands the freshly minted ERC-721 name to the buyer —
///         all in one transaction. Collected tokens are withdrawable by the
///         owner (treasury / buyback & burn).
contract HoodlePaymaster {
    IERC20 public immutable token;
    IRegistryLike public immutable registry;
    address public owner;

    /// 25% off the ETH sticker price when paying in $HOODLE (per product spec).
    uint256 public constant DISCOUNT_BPS = 2_500;
    /// How many token wei one ETH buys — owner-adjustable peg.
    uint256 public tokensPerEth;

    event RegisteredWithToken(
        bytes32 indexed node, address indexed buyer, string fqn, uint256 tokenAmount
    );
    event RateChanged(uint256 tokensPerEth);
    event Funded(address indexed from, uint256 amountEth);

    modifier onlyOwner() {
        require(msg.sender == owner, "paymaster: not owner");
        _;
    }

    constructor(IERC20 token_, IRegistryLike registry_, uint256 tokensPerEth_) {
        require(tokensPerEth_ > 0, "paymaster: rate");
        token = token_;
        registry = registry_;
        owner = msg.sender;
        tokensPerEth = tokensPerEth_;
    }

    /// @dev ETH float used to front registry fees.
    receive() external payable {
        emit Funded(msg.sender, msg.value);
    }

    // ── quoting ───────────────────────────────────────────────────────────

    /// @notice ETH sticker price and the discounted $HOODLE amount for `fqn`.
    function quote(string calldata fqn)
        public
        view
        returns (uint256 ethPrice, uint256 tokenAmount)
    {
        ethPrice = registry.basePrice(_firstLabelLen(fqn));
        uint256 discountedEth = (ethPrice * (10_000 - DISCOUNT_BPS)) / 10_000;
        tokenAmount = (discountedEth * tokensPerEth) / 1e18;
    }

    // ── the flow ──────────────────────────────────────────────────────────

    /// @notice Pay in $HOODLE (−25%), receive the ERC-721 name. Requires a
    ///         prior `approve` of at least the quoted amount.
    function registerWithToken(string calldata fqn, address resolver_, string calldata uri)
        external
        returns (bytes32 node)
    {
        (uint256 ethPrice, uint256 tokenAmount) = quote(fqn);
        require(address(this).balance >= ethPrice, "paymaster: low ETH float");
        require(
            token.transferFrom(msg.sender, address(this), tokenAmount),
            "paymaster: token transfer"
        );

        node = registry.register{value: ethPrice}(
            fqn, resolver_ == address(0) ? msg.sender : resolver_, uri
        );
        registry.transferFrom(address(this), msg.sender, uint256(node));

        emit RegisteredWithToken(node, msg.sender, fqn, tokenAmount);
    }

    // ── admin ─────────────────────────────────────────────────────────────

    function setRate(uint256 tokensPerEth_) external onlyOwner {
        require(tokensPerEth_ > 0, "paymaster: rate");
        tokensPerEth = tokensPerEth_;
        emit RateChanged(tokensPerEth_);
    }

    function withdrawTokens(address to, uint256 amount) external onlyOwner {
        require(token.transfer(to, amount), "paymaster: token transfer");
    }

    function withdrawEth(address to, uint256 amount) external onlyOwner {
        (bool ok, ) = payable(to).call{value: amount}("");
        require(ok, "paymaster: eth send");
    }

    function transferOwnership(address newOwner) external onlyOwner {
        require(newOwner != address(0), "paymaster: zero owner");
        owner = newOwner;
    }

    // ── internals ─────────────────────────────────────────────────────────

    /// @dev Length of the left-most label ("scout" in "scout.defi.agent").
    function _firstLabelLen(string calldata fqn) private pure returns (uint256 len) {
        bytes calldata b = bytes(fqn);
        for (uint256 i = 0; i < b.length; i++) {
            if (b[i] == 0x2e) return i;
        }
        return b.length;
    }
}
