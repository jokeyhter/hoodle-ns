// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {ERC721Base} from "./ERC721Base.sol";

interface IStakingView {
    function stakedOf(address user) external view returns (uint256);
}

/// @title  HoodleRegistry — the .agent namespace registry of Hoodle NS.
/// @notice Names are ERC-721 tokens where tokenId = uint256(namehash(name)),
///         using the ENS-compatible namehash from the spec (cd.md §3.1):
///
///           node = keccak256(abi.encodePacked(parent, keccak256(label)))
///
///         Pricing is tiered by the left-most label length (cd.md §5), fees
///         are split Treasury 40% / Stakers 30% / Buyback&Burn 25% / Category
///         namespace owner 5% (cd.md §4.2). No admin override keys: every
///         mutating call requires the name owner's signature (cd.md §6.2).
contract HoodleRegistry is ERC721Base {
    // ── config ────────────────────────────────────────────────────────────
    uint256 public constant PREMIUM_PRICE = 0.2 ether; // 1–4 chars, permanent
    uint256 public constant STANDARD_PRICE = 0.04 ether; // 5–9 chars, annual
    uint256 public constant ACCESSIBLE_PRICE = 0.004 ether; // 10+ chars, annual
    uint256 public constant VERIFY_FEE = 0.002 ether;
    uint256 public constant GRACE_PERIOD = 30 days;
    uint256 public constant YEAR = 365 days;
    /// 25% registration discount for $HOODLE stakers (cd.md §5).
    uint256 public constant STAKER_DISCOUNT_BPS = 2_500;
    uint256 public constant DISCOUNT_MIN_STAKE = 10_000e18;

    address public immutable treasury;
    address payable public immutable stakingPool;
    address public immutable buybackVault;

    // ── state ─────────────────────────────────────────────────────────────
    struct Record {
        address resolver;
        string metadataURI;
        uint64 expiry; // unix seconds, 0 = permanent
        bool verified;
        string fqn; // fully-qualified name, e.g. "scout.defi.agent"
    }

    mapping(bytes32 => Record) private _records;
    mapping(bytes32 => address[]) private _linkedWallets;
    mapping(bytes32 => mapping(address => bool)) public pendingLink;
    mapping(address => bytes32) public primaryNode; // reverse resolution

    // ── events ────────────────────────────────────────────────────────────
    event NameRegistered(bytes32 indexed node, address indexed owner, string name, uint256 expiry);
    event NameRenewed(bytes32 indexed node, uint256 newExpiry);
    event NameVerified(bytes32 indexed node);
    event NameReleased(bytes32 indexed node);
    event ResolverChanged(bytes32 indexed node, address resolver);
    event MetadataChanged(bytes32 indexed node, string metadataURI);
    event WalletLinkProposed(bytes32 indexed node, address wallet);
    event WalletLinked(bytes32 indexed node, address wallet);
    event PrimaryNameSet(address indexed wallet, bytes32 indexed node);

    constructor(
        address treasury_,
        address payable stakingPool_,
        address buybackVault_
    ) ERC721Base("Hoodle NS Names", "HOODLE-NS") {
        require(treasury_ != address(0), "registry: zero treasury");
        treasury = treasury_;
        stakingPool = stakingPool_;
        buybackVault = buybackVault_;
    }

    // ── registration ──────────────────────────────────────────────────────

    /// @notice Register `fqn` ("scout.agent" or "executor.defi.agent") for
    ///         msg.sender. Premium names (1–4 char label) are permanent;
    ///         others expire after 1 year and are renewable.
    function register(
        string calldata fqn,
        address resolver_,
        string calldata metadataURI_
    ) external payable returns (bytes32 node) {
        bytes memory b = bytes(fqn);
        (uint256 labelLen, uint256 labels) = _validate(b);
        node = namehashOf(fqn);
        uint256 tokenId = uint256(node);

        if (_exists(tokenId)) {
            require(isExpired(node), "registry: name taken");
            _burn(tokenId); // expired + past grace → recycle
        }

        uint256 price = _discounted(basePrice(labelLen), msg.sender);
        require(msg.value >= price, "registry: fee");

        uint64 expiry = labelLen <= 4 ? 0 : uint64(block.timestamp + YEAR);
        _mint(msg.sender, tokenId);
        _records[node] = Record({
            resolver: resolver_ == address(0) ? msg.sender : resolver_,
            metadataURI: metadataURI_,
            expiry: expiry,
            verified: false,
            fqn: fqn
        });
        if (primaryNode[msg.sender] == bytes32(0)) {
            primaryNode[msg.sender] = node;
            emit PrimaryNameSet(msg.sender, node);
        }

        _distribute(price, labels == 3 ? _parentNode(b) : bytes32(0));
        _refund(price);
        emit NameRegistered(node, msg.sender, fqn, expiry);
    }

    /// @notice Extend a non-permanent name by `numYears`.
    function renew(bytes32 node, uint256 numYears) external payable {
        Record storage r = _record(node);
        require(r.expiry != 0, "registry: permanent");
        require(numYears >= 1 && numYears <= 10, "registry: years");

        (uint256 labelLen, uint256 labels) = _validate(bytes(r.fqn));
        uint256 price = _discounted(basePrice(labelLen) * numYears, msg.sender);
        require(msg.value >= price, "registry: fee");

        uint256 base = block.timestamp > r.expiry ? block.timestamp : r.expiry;
        require(block.timestamp <= uint256(r.expiry) + GRACE_PERIOD, "registry: past grace");
        r.expiry = uint64(base + numYears * YEAR);

        _distribute(price, labels == 3 ? _parentNode(bytes(r.fqn)) : bytes32(0));
        _refund(price);
        emit NameRenewed(node, r.expiry);
    }

    /// @notice Set the verified flag (0.002 ETH to the protocol, cd.md §5).
    function verify(bytes32 node) external payable onlyNameOwner(node) {
        require(msg.value >= VERIFY_FEE, "registry: fee");
        Record storage r = _record(node);
        require(!r.verified, "registry: verified");
        r.verified = true;
        _distribute(VERIFY_FEE, bytes32(0));
        _refund(VERIFY_FEE);
        emit NameVerified(node);
    }

    /// @notice Voluntarily release a name for re-registration (cd.md §6.1).
    function release(bytes32 node) external onlyNameOwner(node) {
        _burn(uint256(node));
        delete _records[node];
        delete _linkedWallets[node];
        emit NameReleased(node);
    }

    // ── record management (owner-signed, cd.md §6.2) ──────────────────────

    function setResolver(bytes32 node, address resolver_) external onlyNameOwner(node) {
        require(resolver_ != address(0), "registry: zero resolver");
        _record(node).resolver = resolver_;
        emit ResolverChanged(node, resolver_);
    }

    function setMetadataURI(bytes32 node, string calldata uri) external onlyNameOwner(node) {
        _record(node).metadataURI = uri;
        emit MetadataChanged(node, uri);
    }

    /// @dev Linking needs both signatures: the owner proposes, the wallet accepts.
    function proposeLink(bytes32 node, address wallet) external onlyNameOwner(node) {
        require(wallet != address(0), "registry: zero wallet");
        pendingLink[node][wallet] = true;
        emit WalletLinkProposed(node, wallet);
    }

    function acceptLink(bytes32 node) external {
        require(pendingLink[node][msg.sender], "registry: not proposed");
        delete pendingLink[node][msg.sender];
        _linkedWallets[node].push(msg.sender);
        emit WalletLinked(node, msg.sender);
    }

    function setPrimaryName(bytes32 node) external onlyNameOwner(node) {
        primaryNode[msg.sender] = node;
        emit PrimaryNameSet(msg.sender, node);
    }

    // ── resolution (cd.md §3.3) ───────────────────────────────────────────

    /// @notice Forward resolution: name → owner, resolver, metadata, status.
    function resolve(string calldata fqn)
        external
        view
        returns (
            bytes32 node,
            address owner,
            address resolver,
            string memory metadataURI,
            uint64 expiry,
            bool verified
        )
    {
        node = namehashOf(fqn);
        require(_exists(uint256(node)) && !isExpired(node), "registry: unregistered");
        Record storage r = _records[node];
        return (node, _ownerOf[uint256(node)], r.resolver, r.metadataURI, r.expiry, r.verified);
    }

    /// @notice Reverse resolution: wallet → primary name.
    function reverseResolve(address wallet) external view returns (string memory) {
        bytes32 node = primaryNode[wallet];
        require(node != bytes32(0) && _exists(uint256(node)), "registry: no primary");
        require(_ownerOf[uint256(node)] == wallet, "registry: stale primary");
        return _records[node].fqn;
    }

    function recordOf(bytes32 node)
        external
        view
        returns (Record memory r, address owner, address[] memory linked)
    {
        require(_exists(uint256(node)), "registry: unregistered");
        return (_records[node], _ownerOf[uint256(node)], _linkedWallets[node]);
    }

    function ownerOfNode(bytes32 node) external view returns (address) {
        return _ownerOf[uint256(node)];
    }

    /// @notice True once a name is expired past its 30-day grace period.
    function isExpired(bytes32 node) public view returns (bool) {
        Record storage r = _records[node];
        return r.expiry != 0 && block.timestamp > uint256(r.expiry) + GRACE_PERIOD;
    }

    function available(string calldata fqn) external view returns (bool) {
        bytes32 node = namehashOf(fqn);
        return !_exists(uint256(node)) || isExpired(node);
    }

    function basePrice(uint256 labelLen) public pure returns (uint256) {
        if (labelLen <= 4) return PREMIUM_PRICE;
        if (labelLen <= 9) return STANDARD_PRICE;
        return ACCESSIBLE_PRICE;
    }

    function tokenURI(uint256 tokenId) public view override returns (string memory) {
        require(_exists(tokenId), "ERC721: nonexistent");
        return _records[bytes32(tokenId)].metadataURI;
    }

    // ── namehash (EIP-137-compatible, cd.md §3.1) ─────────────────────────

    function namehashOf(string memory fqn) public pure returns (bytes32 node) {
        bytes memory b = bytes(fqn);
        node = bytes32(0);
        if (b.length == 0) return node;
        uint256 end = b.length;
        for (uint256 i = b.length; i > 0; i--) {
            if (b[i - 1] == 0x2e) {
                node = keccak256(abi.encodePacked(node, keccak256(_substr(b, i, end))));
                end = i - 1;
            }
        }
        node = keccak256(abi.encodePacked(node, keccak256(_substr(b, 0, end))));
    }

    // ── internals ─────────────────────────────────────────────────────────

    modifier onlyNameOwner(bytes32 node) {
        require(_ownerOf[uint256(node)] == msg.sender, "registry: not owner");
        _;
    }

    function _record(bytes32 node) private view returns (Record storage r) {
        require(_exists(uint256(node)), "registry: unregistered");
        r = _records[node];
    }

    function _discounted(uint256 price, address payer) private view returns (uint256) {
        if (
            address(stakingPool) != address(0) &&
            IStakingView(stakingPool).stakedOf(payer) >= DISCOUNT_MIN_STAKE
        ) {
            return (price * (10_000 - STAKER_DISCOUNT_BPS)) / 10_000;
        }
        return price;
    }

    /// @dev Treasury 40 / Stakers 30 / Buyback&Burn 25 / Category owner 5.
    ///      Without a minted category namespace the 5% folds into treasury.
    function _distribute(uint256 amount, bytes32 parentNode_) private {
        if (amount == 0) return;
        uint256 stakers = (amount * 30) / 100;
        uint256 burn = (amount * 25) / 100;
        uint256 royalty;
        address catOwner = parentNode_ == bytes32(0) ? address(0) : _ownerOf[uint256(parentNode_)];
        if (catOwner != address(0) && catOwner != msg.sender) {
            royalty = (amount * 5) / 100;
            _send(catOwner, royalty);
        }
        if (address(stakingPool) != address(0)) _send(stakingPool, stakers);
        else _send(treasury, stakers);
        _send(buybackVault == address(0) ? treasury : buybackVault, burn);
        _send(treasury, amount - stakers - burn - royalty);
    }

    function _refund(uint256 price) private {
        if (msg.value > price) _send(msg.sender, msg.value - price);
    }

    function _send(address to, uint256 amount) private {
        if (amount == 0) return;
        (bool ok, ) = payable(to).call{value: amount}("");
        require(ok, "registry: eth send");
    }

    /// @dev namehash of everything after the first dot ("defi.agent" for
    ///      "executor.defi.agent") — the category namespace node.
    function _parentNode(bytes memory b) private pure returns (bytes32) {
        for (uint256 i = 0; i < b.length; i++) {
            if (b[i] == 0x2e) {
                return namehashOf(string(_substr(b, i + 1, b.length)));
            }
        }
        return bytes32(0);
    }

    /// @dev Validate "<label>[.<category>].agent"; returns (firstLabelLen, labelCount).
    function _validate(bytes memory b) private pure returns (uint256 labelLen, uint256 labels) {
        require(b.length >= 7 && b.length <= 96, "registry: length");
        // must end with ".agent"
        bytes6 suffix;
        assembly {
            suffix := mload(add(add(b, 0x20), sub(mload(b), 6)))
        }
        require(suffix == bytes6(".agent"), "registry: tld");

        uint256 start;
        labels = 1;
        for (uint256 i = 0; i < b.length; i++) {
            bytes1 c = b[i];
            if (c == 0x2e) {
                _checkLabel(b, start, i);
                if (labels == 1) labelLen = i - start;
                labels++;
                start = i + 1;
            } else {
                bool ok = (c >= 0x61 && c <= 0x7a) || (c >= 0x30 && c <= 0x39) || c == 0x2d;
                require(ok, "registry: charset");
            }
        }
        _checkLabel(b, start, b.length);
        require(labels >= 2 && labels <= 3, "registry: hierarchy");
    }

    function _checkLabel(bytes memory b, uint256 start, uint256 end) private pure {
        require(end > start && end - start <= 32, "registry: label length");
        require(b[start] != 0x2d && b[end - 1] != 0x2d, "registry: hyphen edge");
    }

    function _substr(bytes memory b, uint256 start, uint256 end)
        private
        pure
        returns (bytes memory out)
    {
        out = new bytes(end - start);
        for (uint256 i = start; i < end; i++) {
            out[i - start] = b[i];
        }
    }
}
