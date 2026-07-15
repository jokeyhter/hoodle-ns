// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

interface IERC20 {
    function transfer(address to, uint256 value) external returns (bool);
    function transferFrom(address from, address to, uint256 value) external returns (bool);
}

/// @title  HoodleStaking — stake $HOODLE, earn the 30% ETH revenue share.
/// @notice The registry streams 30% of every registration / renewal /
///         verification fee here (cd.md §4.2). Rewards accrue per-share;
///         stakers also unlock the 25% registration discount (cd.md §5),
///         which the registry checks via `stakedOf`.
contract HoodleStaking {
    IERC20 public immutable hoodle;

    uint256 public totalStaked;
    uint256 public accRewardPerShare; // scaled by 1e12
    uint256 public unallocated; // ETH received while nothing was staked

    mapping(address => uint256) public stakedOf;
    mapping(address => uint256) private rewardDebt;
    mapping(address => uint256) private pendingStored;

    event Staked(address indexed user, uint256 amount);
    event Unstaked(address indexed user, uint256 amount);
    event Claimed(address indexed user, uint256 amountEth);
    event RevenueReceived(uint256 amountEth);

    constructor(IERC20 hoodle_) {
        hoodle = hoodle_;
    }

    /// @dev Registry (or anyone) forwards ETH revenue share here.
    receive() external payable {
        uint256 amount = msg.value + unallocated;
        if (totalStaked == 0) {
            unallocated = amount;
        } else {
            unallocated = 0;
            accRewardPerShare += (amount * 1e12) / totalStaked;
        }
        emit RevenueReceived(msg.value);
    }

    function stake(uint256 amount) external {
        require(amount > 0, "stake: zero");
        _harvest(msg.sender);
        require(hoodle.transferFrom(msg.sender, address(this), amount), "stake: transfer");
        stakedOf[msg.sender] += amount;
        totalStaked += amount;
        rewardDebt[msg.sender] = (stakedOf[msg.sender] * accRewardPerShare) / 1e12;
        emit Staked(msg.sender, amount);
    }

    function unstake(uint256 amount) external {
        require(stakedOf[msg.sender] >= amount, "unstake: balance");
        _harvest(msg.sender);
        stakedOf[msg.sender] -= amount;
        totalStaked -= amount;
        rewardDebt[msg.sender] = (stakedOf[msg.sender] * accRewardPerShare) / 1e12;
        require(hoodle.transfer(msg.sender, amount), "unstake: transfer");
        emit Unstaked(msg.sender, amount);
    }

    function claim() external {
        _harvest(msg.sender);
        rewardDebt[msg.sender] = (stakedOf[msg.sender] * accRewardPerShare) / 1e12;
        uint256 amount = pendingStored[msg.sender];
        if (amount > 0) {
            pendingStored[msg.sender] = 0;
            (bool ok, ) = msg.sender.call{value: amount}("");
            require(ok, "claim: send");
            emit Claimed(msg.sender, amount);
        }
    }

    function pendingRewards(address user) external view returns (uint256) {
        return
            pendingStored[user] +
            (stakedOf[user] * accRewardPerShare) / 1e12 -
            rewardDebt[user];
    }

    function _harvest(address user) private {
        uint256 accrued = (stakedOf[user] * accRewardPerShare) / 1e12;
        uint256 owed = accrued - rewardDebt[user];
        if (owed > 0) pendingStored[user] += owed;
    }
}
