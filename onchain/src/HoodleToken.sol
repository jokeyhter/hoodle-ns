// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

/// @title  $HOODLE — protocol token of Hoodle NS (Robinhood Chain / EVM).
/// @notice Plain, dependency-free ERC-20 with burn. Fixed 1B supply minted to
///         the deployer (treasury multisig in production). Robinhood Chain has
///         no native gas token of its own — gas is ETH; $HOODLE is the
///         protocol-level governance / staking / discount asset (cd.md §4).
contract HoodleToken {
    string public constant name = "Hoodle";
    string public constant symbol = "HOODLE";
    uint8 public constant decimals = 18;

    uint256 public totalSupply;
    mapping(address => uint256) public balanceOf;
    mapping(address => mapping(address => uint256)) public allowance;

    event Transfer(address indexed from, address indexed to, uint256 value);
    event Approval(address indexed owner, address indexed spender, uint256 value);

    constructor() {
        totalSupply = 1_000_000_000e18;
        balanceOf[msg.sender] = totalSupply;
        emit Transfer(address(0), msg.sender, totalSupply);
    }

    function transfer(address to, uint256 value) external returns (bool) {
        return _transfer(msg.sender, to, value);
    }

    function transferFrom(address from, address to, uint256 value) external returns (bool) {
        uint256 allowed = allowance[from][msg.sender];
        if (allowed != type(uint256).max) {
            require(allowed >= value, "HOODLE: allowance");
            allowance[from][msg.sender] = allowed - value;
        }
        return _transfer(from, to, value);
    }

    function approve(address spender, uint256 value) external returns (bool) {
        allowance[msg.sender][spender] = value;
        emit Approval(msg.sender, spender, value);
        return true;
    }

    /// @notice Buyback-and-burn sink (25% of registry fees, cd.md §4.2).
    function burn(uint256 value) external {
        require(balanceOf[msg.sender] >= value, "HOODLE: balance");
        balanceOf[msg.sender] -= value;
        totalSupply -= value;
        emit Transfer(msg.sender, address(0), value);
    }

    function _transfer(address from, address to, uint256 value) private returns (bool) {
        require(to != address(0), "HOODLE: zero to");
        require(balanceOf[from] >= value, "HOODLE: balance");
        balanceOf[from] -= value;
        balanceOf[to] += value;
        emit Transfer(from, to, value);
        return true;
    }
}
