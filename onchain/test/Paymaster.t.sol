// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {HoodleRegistry} from "../src/HoodleRegistry.sol";
import {HoodleToken} from "../src/HoodleToken.sol";
import {HoodleStaking, IERC20} from "../src/HoodleStaking.sol";
import {HoodlePaymaster, IRegistryLike} from "../src/HoodlePaymaster.sol";

interface Vm {
    function prank(address) external;
    function startPrank(address) external;
    function stopPrank() external;
    function deal(address, uint256) external;
    function expectRevert(bytes calldata) external;
}

contract PaymasterTest {
    Vm constant vm = Vm(address(uint160(uint256(keccak256("hevm cheat code")))));

    HoodleToken token;
    HoodleStaking staking;
    HoodleRegistry registry;
    HoodlePaymaster paymaster;

    address treasury = address(0xBEEF);
    address buyer = address(0xCAFE);

    uint256 constant RATE = 1_000_000e18; // 1 ETH = 1,000,000 HOODLE

    function setUp() public {
        token = new HoodleToken();
        staking = new HoodleStaking(IERC20(address(token)));
        registry = new HoodleRegistry(treasury, payable(address(staking)), treasury);
        paymaster = new HoodlePaymaster(
            IERC20(address(token)), IRegistryLike(address(registry)), RATE
        );

        vm.deal(address(paymaster), 1 ether); // ETH float
        token.transfer(buyer, 10_000_000e18);
    }

    function test_quote_applies_25_percent_discount() public view {
        // accessible: 0.004 ETH → 0.003 ETH-equiv → 3000 HOODLE at 1M/ETH
        (uint256 ethPrice, uint256 tokenAmount) = paymaster.quote("long-agent-name.agent");
        require(ethPrice == 0.004 ether, "eth price");
        require(tokenAmount == 3_000e18, "token amount");

        // premium: 0.2 → 0.15 ETH-equiv → 150,000 HOODLE
        (, uint256 prem) = paymaster.quote("apex.agent");
        require(prem == 150_000e18, "premium amount");
    }

    function test_register_with_token_end_to_end() public {
        uint256 t0 = treasury.balance;
        vm.startPrank(buyer);
        token.approve(address(paymaster), type(uint256).max);
        bytes32 node = paymaster.registerWithToken("token-paid-agent.agent", address(0), "ar://m");
        vm.stopPrank();

        // buyer owns the ERC-721 name
        require(registry.ownerOfNode(node) == buyer, "buyer owns name");
        // buyer paid 3000 HOODLE
        require(token.balanceOf(buyer) == 10_000_000e18 - 3_000e18, "tokens charged");
        require(token.balanceOf(address(paymaster)) == 3_000e18, "paymaster holds tokens");
        // registry got the FULL ETH price and split it: treasury 45% (40% + 5%
        // unclaimed category royalty) + burn vault (= treasury here) 25% = 70%
        require(treasury.balance - t0 == (0.004 ether * 70) / 100, "treasury split");
        // resolver defaults to the buyer
        (, , address resolver, , , ) = registry.resolve("token-paid-agent.agent");
        require(resolver == buyer, "resolver = buyer");
    }

    function test_reverts_without_float() public {
        HoodlePaymaster dry = new HoodlePaymaster(
            IERC20(address(token)), IRegistryLike(address(registry)), RATE
        );
        vm.startPrank(buyer);
        token.approve(address(dry), type(uint256).max);
        vm.expectRevert(bytes("paymaster: low ETH float"));
        dry.registerWithToken("another-long-agent.agent", address(0), "");
        vm.stopPrank();
    }

    function test_admin_rate_and_withdrawals() public {
        paymaster.setRate(2_000_000e18);
        (, uint256 amt) = paymaster.quote("long-agent-name.agent");
        require(amt == 6_000e18, "rate doubled");

        vm.prank(buyer);
        vm.expectRevert(bytes("paymaster: not owner"));
        paymaster.setRate(1);

        // collect tokens then withdraw them
        vm.startPrank(buyer);
        token.approve(address(paymaster), type(uint256).max);
        paymaster.registerWithToken("withdraw-test-agent.agent", address(0), "");
        vm.stopPrank();
        uint256 held = token.balanceOf(address(paymaster));
        paymaster.withdrawTokens(treasury, held);
        require(token.balanceOf(treasury) == held, "tokens withdrawn");

        uint256 t0 = treasury.balance;
        paymaster.withdrawEth(treasury, 0.01 ether);
        require(treasury.balance - t0 == 0.01 ether, "eth withdrawn");
    }
}
