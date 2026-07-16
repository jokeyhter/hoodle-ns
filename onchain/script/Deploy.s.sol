// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {HoodleToken} from "../src/HoodleToken.sol";
import {HoodleStaking, IERC20} from "../src/HoodleStaking.sol";
import {HoodleRegistry} from "../src/HoodleRegistry.sol";
import {HoodleAgentCard, IRegistryView} from "../src/HoodleAgentCard.sol";

interface Vm {
    function startBroadcast() external;
    function stopBroadcast() external;
    function envOr(string calldata name, address defaultValue) external returns (address);
}

/// Deploy the full Hoodle NS stack to Robinhood Chain:
///
///   TREASURY=0x… BUYBACK_VAULT=0x… \
///   forge script script/Deploy.s.sol --rpc-url $ROBINHOOD_RPC \
///     --private-key $DEPLOYER_KEY --broadcast
contract Deploy {
    Vm constant vm = Vm(address(uint160(uint256(keccak256("hevm cheat code")))));

    event Deployed(address token, address staking, address registry, address agentCard);

    function run() external {
        // Defaults to the project's demo treasury so a bare run works.
        address treasury = vm.envOr("TREASURY", 0x5d452BF8f830cE0dd1236A7cF7eEccbD11f8FBDC);
        address buyback = vm.envOr("BUYBACK_VAULT", treasury);

        vm.startBroadcast();
        HoodleToken token = new HoodleToken();
        HoodleStaking staking = new HoodleStaking(IERC20(address(token)));
        HoodleRegistry registry =
            new HoodleRegistry(treasury, payable(address(staking)), buyback);
        HoodleAgentCard card = new HoodleAgentCard(IRegistryView(address(registry)));
        vm.stopBroadcast();

        emit Deployed(address(token), address(staking), address(registry), address(card));
    }
}
