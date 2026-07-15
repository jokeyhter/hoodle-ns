// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {HoodleRegistry} from "../src/HoodleRegistry.sol";
import {HoodleAgentCard, IRegistryView} from "../src/HoodleAgentCard.sol";
import {HoodleToken} from "../src/HoodleToken.sol";
import {HoodleStaking, IERC20} from "../src/HoodleStaking.sol";

/// Minimal cheatcode surface — keeps the repo dependency-free (no forge-std).
interface Vm {
    function prank(address) external;
    function startPrank(address) external;
    function stopPrank() external;
    function deal(address, uint256) external;
    function warp(uint256) external;
    function expectRevert(bytes calldata) external;
}

contract HoodleTest {
    Vm constant vm = Vm(address(uint160(uint256(keccak256("hevm cheat code")))));

    HoodleToken token;
    HoodleStaking staking;
    HoodleRegistry registry;
    HoodleAgentCard card;

    address treasury = address(0xBEEF);
    address buyback = address(0xB0B);
    address alice = address(0xA11CE);
    address bob = address(0xB0BB);

    function setUp() public {
        token = new HoodleToken();
        staking = new HoodleStaking(IERC20(address(token)));
        registry = new HoodleRegistry(treasury, payable(address(staking)), buyback);
        card = new HoodleAgentCard(IRegistryView(address(registry)));

        vm.deal(alice, 100 ether);
        vm.deal(bob, 100 ether);
        token.transfer(alice, 1_000_000e18);
    }

    // ── namehash ──────────────────────────────────────────────────────────

    function test_namehash_matches_eip137() public view {
        // Vectors from EIP-137.
        require(
            registry.namehashOf("eth") ==
                0x93cdeb708b7545dc668eb9280176169d1c33cfd8ed6f04690a0bcc88a93fc4ae,
            "namehash(eth)"
        );
        require(
            registry.namehashOf("foo.eth") ==
                0xde9b09fd7c5f901e23a3f19fecc54828e9c848539801e86591bd9801b019f84f,
            "namehash(foo.eth)"
        );
    }

    // ── registration & pricing ────────────────────────────────────────────

    function test_register_standard() public {
        vm.prank(alice);
        bytes32 node = registry.register{value: 0.04 ether}("scout.agent", address(0), "ar://m");
        require(registry.ownerOfNode(node) == alice, "owner");
        (, address owner, address resolver, string memory uri, uint64 expiry, bool verified) =
            registry.resolve("scout.agent");
        require(owner == alice && resolver == alice, "resolve fields");
        require(keccak256(bytes(uri)) == keccak256("ar://m"), "metadata uri");
        require(!verified && expiry > 0, "record fields");
        require(
            keccak256(bytes(registry.reverseResolve(alice))) == keccak256("scout.agent"),
            "reverse"
        );
    }

    function test_premium_is_permanent_and_priced() public {
        vm.prank(alice);
        vm.expectRevert(bytes("registry: fee"));
        registry.register{value: 0.04 ether}("apex.agent", address(0), "");

        vm.prank(alice);
        bytes32 node = registry.register{value: 0.2 ether}("apex.agent", address(0), "");
        (HoodleRegistry.Record memory r, , ) = registry.recordOf(node);
        require(r.expiry == 0, "premium permanent");
    }

    function test_accessible_tier_price() public {
        vm.prank(alice);
        registry.register{value: 0.004 ether}("longer-name-agent.agent", address(0), "");
    }

    function test_duplicate_reverts() public {
        vm.prank(alice);
        registry.register{value: 0.04 ether}("scout.agent", address(0), "");
        vm.prank(bob);
        vm.expectRevert(bytes("registry: name taken"));
        registry.register{value: 0.04 ether}("scout.agent", address(0), "");
    }

    function test_expiry_grace_recycle() public {
        vm.prank(alice);
        bytes32 node = registry.register{value: 0.04 ether}("scout.agent", address(0), "");
        // 1 year + 30 days + 1 second later, the name is claimable again.
        vm.warp(block.timestamp + 365 days + 30 days + 1);
        require(registry.isExpired(node), "expired");
        vm.prank(bob);
        registry.register{value: 0.04 ether}("scout.agent", address(0), "");
        require(registry.ownerOfNode(node) == bob, "recycled to bob");
    }

    function test_fee_split_40_30_25_5() public {
        // bob owns the category namespace "defi.agent"
        vm.prank(bob);
        registry.register{value: 0.2 ether}("defi.agent", address(0), "");

        uint256 t0 = treasury.balance;
        uint256 s0 = address(staking).balance;
        uint256 b0 = buyback.balance;
        uint256 bob0 = bob.balance;

        vm.prank(alice);
        registry.register{value: 0.04 ether}("executor.defi.agent", address(0), "");

        require(treasury.balance - t0 == 0.016 ether, "treasury 40%");
        require(address(staking).balance - s0 == 0.012 ether, "stakers 30%");
        require(buyback.balance - b0 == 0.01 ether, "burn 25%");
        require(bob.balance - bob0 == 0.002 ether, "category owner 5%");
    }

    function test_staker_discount() public {
        vm.startPrank(alice);
        token.approve(address(staking), type(uint256).max);
        staking.stake(10_000e18);
        // 25% off: standard 0.04 → 0.03
        registry.register{value: 0.03 ether}("scout.agent", address(0), "");
        vm.stopPrank();
    }

    function test_overpay_refunds() public {
        uint256 before = alice.balance;
        vm.prank(alice);
        registry.register{value: 1 ether}("scout.agent", address(0), "");
        require(before - alice.balance == 0.04 ether, "refund excess");
    }

    // ── record management ─────────────────────────────────────────────────

    function test_renew_verify_resolver_metadata() public {
        vm.startPrank(alice);
        bytes32 node = registry.register{value: 0.04 ether}("scout.agent", address(0), "");
        (HoodleRegistry.Record memory r0, , ) = registry.recordOf(node);

        registry.renew{value: 0.04 ether}(node, 1);
        (HoodleRegistry.Record memory r1, , ) = registry.recordOf(node);
        require(r1.expiry == r0.expiry + 365 days, "renewed +1y");

        registry.verify{value: 0.002 ether}(node);
        registry.setResolver(node, bob);
        registry.setMetadataURI(node, "ar://updated");
        vm.stopPrank();

        (HoodleRegistry.Record memory r2, , ) = registry.recordOf(node);
        require(r2.verified && r2.resolver == bob, "verify+resolver");
        require(keccak256(bytes(r2.metadataURI)) == keccak256("ar://updated"), "metadata");
    }

    function test_link_wallet_needs_both_signatures() public {
        vm.prank(alice);
        bytes32 node = registry.register{value: 0.04 ether}("scout.agent", address(0), "");

        vm.prank(bob);
        vm.expectRevert(bytes("registry: not proposed"));
        registry.acceptLink(node);

        vm.prank(alice);
        registry.proposeLink(node, bob);
        vm.prank(bob);
        registry.acceptLink(node);

        (, , address[] memory linked) = registry.recordOf(node);
        require(linked.length == 1 && linked[0] == bob, "linked");
    }

    function test_only_owner_mutations() public {
        vm.prank(alice);
        bytes32 node = registry.register{value: 0.04 ether}("scout.agent", address(0), "");
        vm.prank(bob);
        vm.expectRevert(bytes("registry: not owner"));
        registry.setResolver(node, bob);
    }

    function test_transfer_moves_ownership() public {
        vm.prank(alice);
        bytes32 node = registry.register{value: 0.04 ether}("scout.agent", address(0), "");
        vm.prank(alice);
        registry.transferFrom(alice, bob, uint256(node));
        require(registry.ownerOfNode(node) == bob, "transferred");
    }

    function test_release() public {
        vm.startPrank(alice);
        bytes32 node = registry.register{value: 0.04 ether}("scout.agent", address(0), "");
        registry.release(node);
        vm.stopPrank();
        vm.prank(bob);
        registry.register{value: 0.04 ether}("scout.agent", address(0), "");
    }

    // ── validation ────────────────────────────────────────────────────────

    function test_validation() public {
        vm.startPrank(alice);
        vm.expectRevert(bytes("registry: tld"));
        registry.register{value: 1 ether}("scout.eth", address(0), "");
        vm.expectRevert(bytes("registry: charset"));
        registry.register{value: 1 ether}("Scout.agent", address(0), "");
        vm.expectRevert(bytes("registry: hyphen edge"));
        registry.register{value: 1 ether}("-scout.agent", address(0), "");
        vm.expectRevert(bytes("registry: hierarchy"));
        registry.register{value: 1 ether}("a.b.c.agent", address(0), "");
        vm.stopPrank();
    }

    // ── AgentCard (ERC-5192) ──────────────────────────────────────────────

    function test_agentcard_soulbound() public {
        vm.startPrank(alice);
        bytes32 node = registry.register{value: 0.04 ether}("scout.agent", address(0), "");
        uint256 id = card.mint(node, "ar://card", true);
        require(card.locked(id), "locked");
        require(card.supportsInterface(0xb45a3c0e), "erc5192 iface");
        vm.expectRevert(bytes("ERC5192: soulbound"));
        card.transferFrom(alice, bob, id);
        vm.stopPrank();
    }

    function test_agentcard_transferable() public {
        vm.startPrank(alice);
        bytes32 node = registry.register{value: 0.04 ether}("scout.agent", address(0), "");
        uint256 id = card.mint(node, "ar://card", false);
        card.transferFrom(alice, bob, id);
        vm.stopPrank();
        require(card.ownerOf(id) == bob, "moved");
    }

    function test_agentcard_only_name_owner() public {
        vm.prank(alice);
        bytes32 node = registry.register{value: 0.04 ether}("scout.agent", address(0), "");
        vm.prank(bob);
        vm.expectRevert(bytes("card: not name owner"));
        card.mint(node, "ar://card", false);
    }

    // ── staking economics ─────────────────────────────────────────────────

    function test_staking_revenue_share() public {
        vm.startPrank(alice);
        token.approve(address(staking), type(uint256).max);
        staking.stake(100_000e18);
        vm.stopPrank();

        // bob registers: 30% of 0.04 = 0.012 ETH flows to the pool
        vm.prank(bob);
        registry.register{value: 0.04 ether}("courier.agent", address(0), "");

        require(staking.pendingRewards(alice) == 0.012 ether, "accrued");
        uint256 before = alice.balance;
        vm.prank(alice);
        staking.claim();
        require(alice.balance - before == 0.012 ether, "claimed");
    }

    function test_token_burn() public {
        uint256 s0 = token.totalSupply();
        token.burn(1_000e18);
        require(token.totalSupply() == s0 - 1_000e18, "burned");
    }
}
