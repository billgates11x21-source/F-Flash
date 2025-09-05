require('dotenv').config({ path: '../.env' });

module.exports = {
  // RPC provider configuration
  RPC_URL: process.env.MAINNET_RPC_URL || "https://eth-mainnet.g.alchemy.com/v2/demo",
  
  // Private key for transaction signing
  PRIVATE_KEY: process.env.PRIVATE_KEY,
  
  // Contract address
  CONTRACT_ADDRESS: process.env.ARBITRAGE_EXECUTOR_ADDRESS,
  
  // DEX router addresses
  UNISWAP_V2_ROUTER: "0x7a250d5630B4cF539739dF2C5dAcb4c659F2488D",
  UNISWAP_V3_ROUTER: "0xE592427A0AEce92De3Edee1F18E0157C05861564",
  SUSHISWAP_ROUTER: "0xd9e1cE17f2641f24aE83637ab66a2cca9C378B9F",
  
  // API endpoints
  ZEROX_API_URL: "https://api.0x.org/swap/v1/quote",
  ONEINCH_API_URL: "https://api.1inch.io/v5.0/1/quote",
  
  // Token pairs to monitor for arbitrage
  TOKEN_PAIRS: [
    {
      // WETH/USDC
      tokenA: "0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2", // WETH
      tokenB: "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48", // USDC
      decimalsA: 18,
      decimalsB: 6
    },
    {
      // WETH/DAI
      tokenA: "0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2", // WETH
      tokenB: "0x6B175474E89094C44Da98b954EedeAC495271d0F", // DAI
      decimalsA: 18,
      decimalsB: 18
    },
    {
      // WBTC/WETH
      tokenA: "0x2260FAC5E5542a773Aa44fBCfeDf7C193bc2C599", // WBTC
      tokenB: "0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2", // WETH
      decimalsA: 8,
      decimalsB: 18
    },
    {
      // LINK/WETH
      tokenA: "0x514910771AF9Ca656af840dff83E8264EcF986CA", // LINK
      tokenB: "0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2", // WETH
      decimalsA: 18,
      decimalsB: 18
    }
  ],
  
  // Arbitrage parameters
  MIN_PROFIT_THRESHOLD: process.env.MIN_PROFIT_THRESHOLD || 0.01, // ETH
  GAS_PRICE_MULTIPLIER: process.env.GAS_PRICE_MULTIPLIER || 1.1,
  MAX_GAS_PRICE: process.env.MAX_GAS_PRICE || 100, // GWEI
  
  // Monitoring parameters
  POLLING_INTERVAL: 1000, // 1 second
  
  // Uniswap V3 fee tiers
  UNISWAP_V3_FEE_TIERS: [500, 3000, 10000]
};