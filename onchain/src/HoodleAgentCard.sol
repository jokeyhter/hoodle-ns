// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {ERC721Base} from "./ERC721Base.sol";

interface IRegistryView {
    function ownerOfNode(bytes32 node) external view returns (address);
}

/// @title  HoodleAgentCard — the capability-manifest NFT of Hoodle NS.
/// @notice One card per registered name; the tokenURI points at the AgentCard
///         JSON manifest on Arweave/IPFS (cd.md §3.2). Cards can be minted as
///         soulbound per ERC-5192 (locked, non-transferable) or left
///         transferable — the agent operator chooses at mint time.
contract HoodleAgentCard is ERC721Base {
    IRegistryView public immutable registry;

    mapping(uint256 => bool) public locked; // ERC-5192
    mapping(uint256 => string) private _uris;
    mapping(bytes32 => uint256) public cardOfNode;

    event CardMinted(bytes32 indexed node, uint256 indexed tokenId, bool soulbound);
    event Locked(uint256 tokenId); // ERC-5192
    event MetadataChanged(uint256 indexed tokenId, string uri);

    constructor(IRegistryView registry_) ERC721Base("Hoodle AgentCard", "HOODLE-CARD") {
        registry = registry_;
    }

    /// @notice Mint the AgentCard for a name you own in the registry.
    function mint(bytes32 node, string calldata uri, bool soulbound)
        external
        returns (uint256 tokenId)
    {
        require(registry.ownerOfNode(node) == msg.sender, "card: not name owner");
        require(cardOfNode[node] == 0, "card: exists");
        tokenId = uint256(keccak256(abi.encodePacked("hoodle:agentcard", node)));
        _mint(msg.sender, tokenId);
        _uris[tokenId] = uri;
        cardOfNode[node] = tokenId;
        if (soulbound) {
            locked[tokenId] = true;
            emit Locked(tokenId);
        }
        emit CardMinted(node, tokenId, soulbound);
    }

    function setTokenURI(uint256 tokenId, string calldata uri) external {
        require(ownerOf(tokenId) == msg.sender, "card: not owner");
        _uris[tokenId] = uri;
        emit MetadataChanged(tokenId, uri);
    }

    function tokenURI(uint256 tokenId) public view override returns (string memory) {
        require(_exists(tokenId), "ERC721: nonexistent");
        return _uris[tokenId];
    }

    function supportsInterface(bytes4 interfaceId) public view override returns (bool) {
        return interfaceId == 0xb45a3c0e /* ERC-5192 */ || super.supportsInterface(interfaceId);
    }

    /// @dev ERC-5192: locked cards cannot move (mint/burn still allowed).
    function _beforeTransfer(address from, address to, uint256 tokenId) internal override {
        if (from != address(0) && to != address(0)) {
            require(!locked[tokenId], "ERC5192: soulbound");
        }
    }
}
