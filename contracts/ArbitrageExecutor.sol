// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

import "./interfaces/IBalancerVault.sol";
import "./interfaces/IUniswapV2Router.sol";
import "./interfaces/IUniswapV3Router.sol";
import "./interfaces/ISushiSwapRouter.sol";
import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/security/ReentrancyGuard.sol";

/**
 * @title ArbitrageExecutor
 * @dev Contract for executing arbitrage opportunities using Balancer flashloans
 */
contract ArbitrageExecutor is IFlashLoanRecipient, Ownable, ReentrancyGuard {
    // Balancer V2 Vault address (mainnet)
    IBalancerVault private constant BALANCER_VAULT = IBalancerVault(0xBA12222222228d8Ba445958a75a0704d566BF2C8);
    
    // DEX Router addresses (mainnet)
    address public constant UNISWAP_V2_ROUTER = 0x7a250d5630B4cF539739dF2C5dAcb4c659F2488D;
    address public constant UNISWAP_V3_ROUTER = 0xE592427A0AEce92De3Edee1F18E0157C05861564;
    address public constant SUSHISWAP_ROUTER = 0xd9e1cE17f2641f24aE83637ab66a2cca9C378B9F;
    
    // Enum for DEX selection
    enum DEX { UNISWAP_V2, UNISWAP_V3, SUSHISWAP }
    
    // Struct for swap instructions
    struct SwapInstruction {
        DEX dex;
        address tokenIn;
        address tokenOut;
        uint256 amountIn;
        uint256 amountOutMin;
        uint24 fee;  // Only used for Uniswap V3
    }
    
    // Events
    event ArbitrageExecuted(address indexed initiator, uint256 profit);
    event TokensWithdrawn(address indexed token, address indexed to, uint256 amount);
    event ETHWithdrawn(address indexed to, uint256 amount);
    
    /**
     * @dev Constructor
     */
    constructor() Ownable(msg.sender) {}
    
    /**
     * @dev Execute arbitrage using flashloan
     * @param token The token to borrow in the flashloan
     * @param amount The amount to borrow
     * @param swapInstructions Array of swap instructions to execute
     */
    function executeArbitrage(
        address token,
        uint256 amount,
        SwapInstruction[] calldata swapInstructions
    ) external onlyOwner nonReentrant {
        require(swapInstructions.length > 0, "No swap instructions provided");
        
        // Prepare flashloan parameters
        IERC20[] memory tokens = new IERC20[](1);
        tokens[0] = IERC20(token);
        
        uint256[] memory amounts = new uint256[](1);
        amounts[0] = amount;
        
        // Encode swap instructions as userData for the flashloan callback
        bytes memory userData = abi.encode(swapInstructions);
        
        // Execute flashloan
        BALANCER_VAULT.flashLoan(this, tokens, amounts, userData);
    }
    
    /**
     * @dev Flashloan callback function
     * @param tokens Array of token addresses
     * @param amounts Array of token amounts
     * @param feeAmounts Array of fee amounts
     * @param userData Encoded swap instructions
     */
    function receiveFlashLoan(
        IERC20[] memory tokens,
        uint256[] memory amounts,
        uint256[] memory feeAmounts,
        bytes memory userData
    ) external override nonReentrant {
        require(msg.sender == address(BALANCER_VAULT), "Only Balancer Vault can call");
        
        // Decode swap instructions
        SwapInstruction[] memory swapInstructions = abi.decode(userData, (SwapInstruction[]));
        
        // Execute swaps
        for (uint i = 0; i < swapInstructions.length; i++) {
            SwapInstruction memory instruction = swapInstructions[i];
            
            // Approve token spending
            IERC20(instruction.tokenIn).approve(getRouterAddress(instruction.dex), instruction.amountIn);
            
            // Execute swap based on DEX type
            if (instruction.dex == DEX.UNISWAP_V2) {
                executeUniswapV2Swap(instruction);
            } else if (instruction.dex == DEX.UNISWAP_V3) {
                executeUniswapV3Swap(instruction);
            } else if (instruction.dex == DEX.SUSHISWAP) {
                executeSushiSwapSwap(instruction);
            }
        }
        
        // Calculate profit
        uint256 initialAmount = amounts[0];
        uint256 finalAmount = IERC20(tokens[0]).balanceOf(address(this));
        uint256 repayAmount = initialAmount + feeAmounts[0];
        
        require(finalAmount >= repayAmount, "Arbitrage not profitable");
        
        // Repay flashloan
        tokens[0].transfer(address(BALANCER_VAULT), repayAmount);
        
        // Calculate and log profit
        uint256 profit = finalAmount - repayAmount;
        emit ArbitrageExecuted(owner(), profit);
    }
    
    /**
     * @dev Execute swap on Uniswap V2
     * @param instruction Swap instruction
     */
    function executeUniswapV2Swap(SwapInstruction memory instruction) internal {
        address[] memory path = new address[](2);
        path[0] = instruction.tokenIn;
        path[1] = instruction.tokenOut;
        
        IUniswapV2Router(UNISWAP_V2_ROUTER).swapExactTokensForTokens(
            instruction.amountIn,
            instruction.amountOutMin,
            path,
            address(this),
            block.timestamp + 300 // 5 minutes deadline
        );
    }
    
    /**
     * @dev Execute swap on Uniswap V3
     * @param instruction Swap instruction
     */
    function executeUniswapV3Swap(SwapInstruction memory instruction) internal {
        IUniswapV3Router.ExactInputSingleParams memory params = IUniswapV3Router.ExactInputSingleParams({
            tokenIn: instruction.tokenIn,
            tokenOut: instruction.tokenOut,
            fee: instruction.fee,
            recipient: address(this),
            deadline: block.timestamp + 300, // 5 minutes deadline
            amountIn: instruction.amountIn,
            amountOutMinimum: instruction.amountOutMin,
            sqrtPriceLimitX96: 0
        });
        
        IUniswapV3Router(UNISWAP_V3_ROUTER).exactInputSingle(params);
    }
    
    /**
     * @dev Execute swap on SushiSwap
     * @param instruction Swap instruction
     */
    function executeSushiSwapSwap(SwapInstruction memory instruction) internal {
        address[] memory path = new address[](2);
        path[0] = instruction.tokenIn;
        path[1] = instruction.tokenOut;
        
        ISushiSwapRouter(SUSHISWAP_ROUTER).swapExactTokensForTokens(
            instruction.amountIn,
            instruction.amountOutMin,
            path,
            address(this),
            block.timestamp + 300 // 5 minutes deadline
        );
    }
    
    /**
     * @dev Get router address based on DEX enum
     * @param dex DEX enum value
     * @return Router address
     */
    function getRouterAddress(DEX dex) internal pure returns (address) {
        if (dex == DEX.UNISWAP_V2) {
            return UNISWAP_V2_ROUTER;
        } else if (dex == DEX.UNISWAP_V3) {
            return UNISWAP_V3_ROUTER;
        } else if (dex == DEX.SUSHISWAP) {
            return SUSHISWAP_ROUTER;
        }
        revert("Invalid DEX");
    }
    
    /**
     * @dev Withdraw tokens from the contract
     * @param token Token address
     * @param to Recipient address
     * @param amount Amount to withdraw
     */
    function withdrawToken(address token, address to, uint256 amount) external onlyOwner {
        IERC20(token).transfer(to, amount);
        emit TokensWithdrawn(token, to, amount);
    }
    
    /**
     * @dev Withdraw ETH from the contract
     * @param to Recipient address
     * @param amount Amount to withdraw
     */
    function withdrawETH(address payable to, uint256 amount) external onlyOwner {
        to.transfer(amount);
        emit ETHWithdrawn(to, amount);
    }
    
    /**
     * @dev Receive function to accept ETH
     */
    receive() external payable {}
}