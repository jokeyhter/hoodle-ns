// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {HoodleStaking, IERC20} from "../src/HoodleStaking.sol";
import {HoodleRegistry} from "../src/HoodleRegistry.sol";
import {HoodleAgentCard, IRegistryView} from "../src/HoodleAgentCard.sol";

interface Vm {
    function startBroadcast() external;
    function stopBroadcast() external;
    function envAddress(string calldata name) external returns (address);
    function envOr(string calldata name, address defaultValue) external returns (address);
}

/// Re-deploys the protocol around an EXISTING (externally launched) token:
/// staking, registry and agent card bind to it so the new token powers the
/// 25% staker discount and the 30% ETH revenue share.
///
///   NEW_TOKEN=0x… forge script script/Upgrade.s.sol \
///     --rpc-url $ROBINHOOD_RPC --private-key $DEPLOYER_KEY --broadcast
contract Upgrade {
    Vm constant vm = Vm(address(uint160(uint256(keccak256("hevm cheat code")))));

    event Upgraded(address token, address staking, address registry, address agentCard);

    function run() external {
        address token = vm.envAddress("NEW_TOKEN");
        address treasury = vm.envOr("TREASURY", 0x5d452BF8f830cE0dd1236A7cF7eEccbD11f8FBDC);
        address buyback = vm.envOr("BUYBACK_VAULT", treasury);

        vm.startBroadcast();
        HoodleStaking staking = new HoodleStaking(IERC20(token));
        HoodleRegistry registry =
            new HoodleRegistry(treasury, payable(address(staking)), buyback);
        HoodleAgentCard card = new HoodleAgentCard(IRegistryView(address(registry)));
        vm.stopBroadcast();

        emit Upgraded(token, address(staking), address(registry), address(card));
    }
}
